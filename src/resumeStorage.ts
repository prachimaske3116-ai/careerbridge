export type ResumeDocument = {
  id: string
  name: string
  type: string
  size: number
  uploadedAt: string
}

type StoredResume = ResumeDocument & { blob: Blob }

const DATABASE = 'careerbridge-documents'
const STORE = 'resumes'
const MAX_FILE_SIZE = 15 * 1024 * 1024

let databasePromise: Promise<IDBDatabase> | undefined

export function validateResumeFile(file: Pick<File, 'name' | 'size'>): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (!['pdf', 'doc', 'docx'].includes(extension ?? '')) return 'Upload a PDF, DOC, or DOCX file.'
  if (file.size === 0) return 'The selected file is empty.'
  if (file.size > MAX_FILE_SIZE) return 'Resume files must be 15 MB or smaller.'
  return null
}

function openDatabase(): Promise<IDBDatabase> {
  if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is unavailable in this browser.'))
  if (!databasePromise) {
    databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1)
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE, { keyPath: 'id' })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('Could not open local resume storage.'))
      request.onblocked = () => reject(new Error('Local resume storage is blocked by another open CareerBridge tab.'))
    }).catch(error => {
      databasePromise = undefined
      throw error
    })
  }
  const pending = databasePromise
  if (!pending) return Promise.reject(new Error('Local resume storage could not be initialized.'))
  return pending
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Resume storage operation failed.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Resume storage operation was cancelled.'))
  })
}

export async function listResumeDocuments(): Promise<ResumeDocument[]> {
  const database = await openDatabase()
  const transaction = database.transaction(STORE, 'readonly')
  const request = transaction.objectStore(STORE).getAll() as IDBRequest<StoredResume[]>
  const documents = await new Promise<StoredResume[]>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not list resume documents.'))
  })
  return documents.map(({ id, name, type, size, uploadedAt }) => ({ id, name, type, size, uploadedAt }))
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
}

export async function saveResumeDocument(file: File): Promise<ResumeDocument> {
  const validation = validateResumeFile(file)
  if (validation) throw new Error(validation)
  const database = await openDatabase()
  const document: StoredResume = {
    id: crypto.randomUUID(),
    name: file.name,
    type: file.type,
    size: file.size,
    uploadedAt: new Date().toISOString(),
    blob: file.slice(0, file.size, file.type),
  }
  const transaction = database.transaction(STORE, 'readwrite')
  transaction.objectStore(STORE).put(document)
  await transactionDone(transaction)
  const { blob: _blob, ...metadata } = document
  return metadata
}

export async function downloadResumeDocument(id: string): Promise<{ name: string; blob: Blob }> {
  const database = await openDatabase()
  const transaction = database.transaction(STORE, 'readonly')
  const request = transaction.objectStore(STORE).get(id) as IDBRequest<StoredResume | undefined>
  const document = await new Promise<StoredResume | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not read the selected resume.'))
  })
  if (!document) throw new Error('This resume is no longer available in local storage.')
  return { name: document.name, blob: document.blob }
}

export async function deleteResumeDocument(id: string): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(STORE, 'readwrite')
  transaction.objectStore(STORE).delete(id)
  await transactionDone(transaction)
}

export async function clearResumeDocuments(): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(STORE, 'readwrite')
  transaction.objectStore(STORE).clear()
  await transactionDone(transaction)
}

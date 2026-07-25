export async function pickDirectory() {
  if (!('showDirectoryPicker' in window)) {
    throw new Error('Seu navegador não suporta acesso ao sistema de arquivos. Use Chrome ou Edge.')
  }
  return await window.showDirectoryPicker()
}

export function isFileSystemSupported() {
  return 'showDirectoryPicker' in window
}

export async function createProjectStructure(dirHandle, project) {
  const folders = ['sprites', 'tiles', 'levels', 'audio']
  for (const folder of folders) {
    await dirHandle.getDirectoryHandle(folder, { create: true })
  }

  const projectFile = {
    name: project.name,
    width: project.width,
    height: project.height,
    version: '0.1',
    createdAt: project.createdAt,
    updatedAt: new Date().toISOString()
  }

  const fileHandle = await dirHandle.getFileHandle('project.json', { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(JSON.stringify(projectFile, null, 2))
  await writable.close()
}

export async function loadProjectFromFolder(dirHandle) {
  try {
    const fileHandle = await dirHandle.getFileHandle('project.json')
    const file = await fileHandle.getFile()
    const content = await file.text()
    return JSON.parse(content)
  } catch (e) {
    throw new Error('Esta pasta não contém um projeto válido (project.json não encontrado).')
  }
}

export async function saveProjectData(dirHandle, data) {
  const fileHandle = await dirHandle.getFileHandle('project.json', { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(JSON.stringify(data, null, 2))
  await writable.close()
}

export async function doesProjectExist(dirHandle) {
  try {
    await dirHandle.getFileHandle('project.json')
    return true
  } catch {
    return false
  }
}

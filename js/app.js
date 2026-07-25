import { saveProjectHandle, getAllProjects, getProjectById, deleteProject, updateProjectHandle } from './db.js'
import { pickDirectory, createProjectStructure, loadProjectFromFolder, isFileSystemSupported, doesProjectExist } from './fs.js'

const modal = document.getElementById('new-project-modal')
const btnNewProject = document.getElementById('btn-new-project')
const btnLoadProject = document.getElementById('btn-load-project')
const btnOpenFolder = document.getElementById('btn-open-folder')
const btnOpenFolderRecent = document.getElementById('btn-open-folder-recent')
const btnCloseModal = document.getElementById('close-modal')
const btnCancel = document.getElementById('cancel-modal')
const form = document.getElementById('new-project-form')
const recentProjectsList = document.getElementById('recent-projects')
const fsWarning = document.getElementById('fs-warning')

const allActionBtns = [btnNewProject, btnLoadProject, btnOpenFolder, btnOpenFolderRecent]

if (!isFileSystemSupported()) {
  fsWarning.style.display = 'flex'
  for (const btn of allActionBtns) {
    btn.disabled = true
    btn.style.opacity = '0.5'
    btn.style.cursor = 'not-allowed'
  }
}

function openModal() {
  modal.showModal()
  document.getElementById('project-name').focus()
}

function closeModal() {
  modal.close()
}

btnNewProject.addEventListener('click', openModal)

btnCloseModal.addEventListener('click', closeModal)
btnCancel.addEventListener('click', closeModal)

modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal()
})

btnOpenFolder.addEventListener('click', openExistingProject)
btnOpenFolderRecent.addEventListener('click', openExistingProject)

form.addEventListener('submit', async (e) => {
  e.preventDefault()

  const name = document.getElementById('project-name').value.trim()
  const width = parseInt(document.getElementById('project-width').value)
  const height = parseInt(document.getElementById('project-height').value)
  if (!name) return

  const submitBtn = form.querySelector('button[type="submit"]')
  const originalText = submitBtn.textContent
  submitBtn.disabled = true
  submitBtn.textContent = 'Escolhendo pasta...'

  try {
    const dirHandle = await pickDirectory()

    const exists = await doesProjectExist(dirHandle)
    if (exists) {
      if (!confirm('Esta pasta já contém um projeto. Deseja sobrescrever?')) {
        submitBtn.disabled = false
        submitBtn.textContent = originalText
        return
      }
    }

    submitBtn.textContent = 'Criando projeto...'

    const project = {
      name,
      width,
      height,
      createdAt: new Date().toISOString(),
      handle: dirHandle
    }

    await createProjectStructure(dirHandle, project)
    const id = await saveProjectHandle(project)

    closeModal()
    form.reset()
    document.getElementById('project-name').value = ''
    document.getElementById('project-width').value = '800'
    document.getElementById('project-height').value = '600'

    renderRecentProjects()
    startEditor({ ...project, id })
  } catch (err) {
    if (err.name !== 'AbortError' && err.name !== 'SecurityError') {
      alert(err.message || 'Erro ao criar projeto.')
    }
  } finally {
    submitBtn.disabled = false
    submitBtn.textContent = originalText
  }
})

btnLoadProject.addEventListener('click', async () => {
  const projects = await getAllProjects()

  if (projects.length === 0) {
    const choice = confirm('Nenhum projeto recente. Deseja abrir uma pasta existente?')
    if (choice) {
      await openExistingProject()
    } else {
      openModal()
    }
    return
  }

  const section = document.querySelector('.recent-projects')
  section.scrollIntoView({ behavior: 'smooth' })
})

async function openExistingProject() {
  try {
    const dirHandle = await pickDirectory()
    const projectData = await loadProjectFromFolder(dirHandle)

    const project = {
      name: projectData.name,
      width: projectData.width,
      height: projectData.height,
      createdAt: projectData.createdAt,
      handle: dirHandle
    }

    const existing = (await getAllProjects()).find(p => p.name === projectData.name)
    if (existing) {
      project.id = existing.id
      await updateProjectHandle(existing.id, project)
    } else {
      const id = await saveProjectHandle(project)
      project.id = id
    }

    await renderRecentProjects()
    startEditor(project)
  } catch (err) {
    if (err.name !== 'AbortError' && err.name !== 'SecurityError') {
      alert(err.message)
    }
  }
}

async function renderRecentProjects() {
  const projects = await getAllProjects()

  if (projects.length === 0) {
    recentProjectsList.innerHTML = `
      <div class="empty-state">
        <p>Nenhum projeto recente</p>
        <span>Crie um novo projeto ou clique em "Carregar Projeto" para abrir uma pasta existente</span>
      </div>
    `
    return
  }

  recentProjectsList.innerHTML = ''

  const sorted = [...projects].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  for (const project of sorted) {
    const item = document.createElement('button')
    item.className = 'project-item'
    const date = new Date(project.createdAt)
    const formatted = date.toLocaleDateString('pt-BR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
    item.innerHTML = `
      <div class="project-item-info">
        <span class="project-item-name">${escapeHtml(project.name)}</span>
        <span class="project-item-meta">${project.width}x${project.height} &middot; ${formatted}</span>
      </div>
      <div class="project-item-actions">
        <button class="project-item-delete" data-id="${project.id}" title="Remover dos recentes">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
          </svg>
        </button>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 18l6-6-6-6"/>
        </svg>
      </div>
    `

    const deleteBtn = item.querySelector('.project-item-delete')
    deleteBtn.addEventListener('click', async (e) => {
      e.stopPropagation()
      if (confirm(`Remover "${project.name}" da lista de recentes?`)) {
        await deleteProject(project.id)
        await renderRecentProjects()
      }
    })

    item.addEventListener('click', async () => {
      try {
        const dirHandle = project.handle
        if (!dirHandle) {
          const reloaded = await getProjectById(project.id)
          if (!reloaded || !reloaded.handle) {
            alert('Não foi possível acessar a pasta do projeto. Selecione manualmente.')
            const newHandle = await pickDirectory()
            const data = await loadProjectFromFolder(newHandle)
            project.handle = newHandle
            await updateProjectHandle(project.id, project)
            startEditor(project)
            return
          }
        }
        startEditor(project)
      } catch {
        alert('Não foi possível abrir o projeto. A pasta pode ter sido movida ou excluída.\nUse "Carregar Projeto" para localizá-la manualmente.')
      }
    })

    recentProjectsList.appendChild(item)
  }
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

function startEditor(project) {
  const serializable = {
    id: project.id,
    name: project.name,
    width: project.width,
    height: project.height,
    createdAt: project.createdAt
  }
  localStorage.setItem('gameEngineCurrentProject', JSON.stringify(serializable))
  window.location.href = 'editor.html'
}

renderRecentProjects()

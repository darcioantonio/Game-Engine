const STORAGE_KEY = 'gameEngineTheme'

function getPreferredTheme() {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored) return stored

  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

function toggleTheme() {
  const isDark = document.documentElement.classList.contains('dark')
  const theme = isDark ? 'light' : 'dark'
  localStorage.setItem(STORAGE_KEY, theme)
  applyTheme(theme)
  return theme
}

applyTheme(getPreferredTheme())

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  if (!localStorage.getItem(STORAGE_KEY)) {
    applyTheme(e.matches ? 'dark' : 'light')
  }
})

export { toggleTheme, applyTheme, getPreferredTheme }

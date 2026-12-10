import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import './App.css'

const roleOptions = [
  { id: 'admin', label: 'Administrator', login: '/admin/login' },
  { id: 'vaspitac', label: 'Vaspitač', login: '/vaspitac/login' },
  { id: 'staratelj', label: 'Roditelj', login: '/staratelj/login' },
]

const navigation = {
  admin: [
    { id: 'dashboard', label: 'Pregled', icon: 'home' },
    { id: 'children', label: 'Djeca', icon: 'children' },
    { id: 'groups', label: 'Grupe', icon: 'group' },
    { id: 'educators', label: 'Vaspitači', icon: 'educator' },
    { id: 'guardians', label: 'Roditelji', icon: 'guardian' },
    { id: 'enrollment', label: 'Upisi', icon: 'enrollment' },
    { id: 'activities', label: 'Dnevnik aktivnosti', icon: 'activity' },
  ],
  vaspitac: [
    { id: 'dashboard', label: 'Pregled', icon: 'home' },
    { id: 'children', label: 'Moja grupa', icon: 'children' },
    { id: 'groups', label: 'Grupe', icon: 'group' },
    { id: 'activities', label: 'Dnevnik aktivnosti', icon: 'activity' },
  ],
  staratelj: [
    { id: 'dashboard', label: 'Pregled', icon: 'home' },
    { id: 'children', label: 'Moja djeca', icon: 'children' },
    { id: 'enrollment', label: 'Zahtjevi za upis', icon: 'enrollment' },
    { id: 'activities', label: 'Dnevnik aktivnosti', icon: 'activity' },
  ],
}

const pageTitles = {
  dashboard: 'Pregled',
  children: 'Djeca',
  groups: 'Grupe',
  educators: 'Vaspitači',
  guardians: 'Roditelji',
  enrollment: 'Upisi',
  activities: 'Dnevnik aktivnosti',
}

const emptyPage = { loading: true, error: '', data: null }

function getStoredSession() {
  try {
    const stored = JSON.parse(localStorage.getItem('vrtic-session') || 'null')
    return stored?.token && roleOptions.some((role) => role.id === stored.role) ? stored : null
  } catch {
    return null
  }
}

function roleName(role) {
  return roleOptions.find((item) => item.id === role)?.label || 'Korisnik'
}

function getId(record, kind) {
  return record?.[`${kind}_id`] || record?._id || ''
}

function personName(record) {
  return [record?.ime, record?.prezime].filter(Boolean).join(' ') || record?.username || 'Bez imena'
}

function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('bs', options).format(date)
}

function ageFromDate(value) {
  if (!value) return ''
  const birth = new Date(value)
  if (Number.isNaN(birth.getTime())) return ''
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age -= 1
  return age >= 0 ? `${age} ${age === 1 ? 'godina' : age < 5 ? 'godine' : 'godina'}` : ''
}

function Icon({ name, size = 20 }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    children: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.2a3 3 0 0 1 0 5.6M18 14a5 5 0 0 1 3 4.6V20" /></>,
    group: <><circle cx="12" cy="8" r="3" /><path d="M5 20v-1a7 7 0 0 1 14 0v1M4 5l1-2m15 2-1-2" /></>,
    educator: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0M16 4l1 2 2 .3-1.5 1.5.4 2.2-2-1-2 1 .4-2.2L12 6.3l2-.3z" /></>,
    guardian: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1m2-10a3 3 0 1 0 0-6m1 10a5 5 0 0 1 3 4.5V20" /></>,
    enrollment: <><path d="M7 3h10v18H5V5h2" /><path d="M9 3v4h6V3M8 12h6m-6 4h6m3-4 1 1 2-2" /></>,
    activity: <><path d="M4 19V5m0 14h17" /><path d="m7 15 4-4 3 2 5-6" /><circle cx="19" cy="7" r="1" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14m-7-7 7 7-7 7" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15z" /><path d="M13 6 18 11" /></>,
    trash: <><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" /></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" /></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  }

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] || paths.spark}
    </svg>
  )
}

async function getPageData(page, session, enrollmentStatus) {
  const token = session.token
  if (page === 'dashboard') {
    if (session.role === 'admin') {
      const [children, groups, educators, guardians, requests] = await Promise.all([
        api('/dijete', { token }),
        api('/grupa', { token }),
        api('/vaspitac', { token }),
        api('/staratelji', { token }),
        api('/upisi?status=na_cekanju', { token }),
      ])
      return { data: { children, groups, educators, guardians, requests }, references: { groups, educators, guardians } }
    }
    if (session.role === 'vaspitac') {
      const [profile, children, groups] = await Promise.all([
        api('/vaspitac/me', { token }),
        api('/vaspitac/grupa-djeca', { token }),
        api('/grupa', { token }),
      ])
      return { data: { profile, children, groups }, references: { groups } }
    }
    const [profile, children, requests] = await Promise.all([
      api('/staratelj/me', { token }),
      api('/staratelj/djeca', { token }),
      api('/staratelj/zahtjevi', { token }),
    ])
    return { data: { profile, children, requests } }
  }

  if (page === 'children') {
    const endpoint = session.role === 'admin'
      ? '/dijete'
      : session.role === 'vaspitac' ? '/vaspitac/grupa-djeca' : '/staratelj/djeca'
    if (session.role === 'admin') {
      const [children, groups, guardians] = await Promise.all([
        api(endpoint, { token }),
        api('/grupa', { token }),
        api('/staratelji', { token }),
      ])
      return { data: children, references: { groups, guardians } }
    }
    return { data: await api(endpoint, { token }) }
  }

  if (page === 'groups') {
    const [groups, children] = await Promise.all([
      api('/grupa', { token }),
      api(session.role === 'admin' ? '/dijete' : '/vaspitac/grupa-djeca', { token }),
    ])
    if (session.role === 'admin') {
      const educators = await api('/vaspitac', { token })
      return { data: { groups, children }, references: { groups, educators } }
    }
    return { data: { groups, children }, references: { groups } }
  }

  if (page === 'educators') {
    const [educators, groups] = await Promise.all([
      api('/vaspitac', { token }),
      api('/grupa', { token }),
    ])
    return { data: educators, references: { groups, educators } }
  }

  if (page === 'guardians') return { data: await api('/staratelji', { token }) }

  if (page === 'enrollment') {
    const endpoint = session.role === 'admin'
      ? `/upisi${enrollmentStatus === 'sve' ? '' : `?status=${encodeURIComponent(enrollmentStatus)}`}`
      : '/staratelj/zahtjevi'
    if (session.role === 'admin') {
      const [requests, groups] = await Promise.all([api(endpoint, { token }), api('/grupa', { token })])
      return { data: requests, references: { groups } }
    }
    return { data: await api(endpoint, { token }) }
  }

  if (page === 'activities') {
    const endpoint = session.role === 'admin'
      ? '/dijete'
      : session.role === 'vaspitac' ? '/vaspitac/grupa-djeca' : '/staratelj/djeca'
    return { data: await api(endpoint, { token }) }
  }

  return { data: null }
}

function App() {
  const [session, setSession] = useState(getStoredSession)
  const [today] = useState(() => new Date())
  const [page, setPage] = useState('dashboard')
  const [pageState, setPageState] = useState(emptyPage)
  const [references, setReferences] = useState({})
  const [enrollmentStatus, setEnrollmentStatus] = useState('sve')
  const [selectedChildId, setSelectedChildId] = useState('')
  const [activities, setActivities] = useState({ loading: false, error: '', data: [] })
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialog, setDialog] = useState(null)
  const [toast, setToast] = useState(null)
  const [search, setSearch] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => setToast(null), 3600)
  }, [])

  useEffect(() => {
    if (!session) return undefined
    let active = true
    getPageData(page, session, enrollmentStatus)
      .then((result) => {
        if (!active) return
        setPageState({ loading: false, error: '', data: result.data })
        if (result.references) setReferences((current) => ({ ...current, ...result.references }))
      })
      .catch((error) => {
        if (!active) return
        if (error.status === 401) {
          localStorage.removeItem('vrtic-session')
          setSession(null)
          showToast('Sesija je istekla. Prijavite se ponovo.', 'error')
          return
        }
        setPageState({ loading: false, error: error.message || 'Podaci se trenutno ne mogu učitati.', data: null })
      })
    return () => { active = false }
  }, [page, session, enrollmentStatus, refreshKey, showToast])

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        const searchInput = document.querySelector('.search-box input')
        if (searchInput) {
          event.preventDefault()
          searchInput.focus()
        }
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  const activityChildren = page === 'activities' && Array.isArray(pageState.data) ? pageState.data : []
  const selectedActivityChildId = activityChildren.some((child) => getId(child, 'dijete') === selectedChildId)
    ? selectedChildId
    : getId(activityChildren[0], 'dijete')

  useEffect(() => {
    if (page !== 'activities' || pageState.loading || !session || !selectedActivityChildId) return undefined
    let active = true
    api(`/dijete/${encodeURIComponent(selectedActivityChildId)}/aktivnosti`, { token: session.token })
      .then((data) => { if (active) setActivities({ loading: false, error: '', data }) })
      .catch((error) => { if (active) setActivities({ loading: false, error: error.message || 'Dnevnik se ne može učitati.', data: [] }) })
    return () => { active = false }
  }, [page, pageState.loading, selectedActivityChildId, session, refreshKey])

  const signOut = () => {
    localStorage.removeItem('vrtic-session')
    setSession(null)
    setPage('dashboard')
    setPageState(emptyPage)
    setReferences({})
    setDialog(null)
  }

  const navigate = (nextPage) => {
    if (nextPage === page) {
      refresh()
      setMobileNavOpen(false)
      return
    }
    setPage(nextPage)
    setPageState({ loading: true, error: '', data: null })
    if (nextPage === 'activities') setActivities({ loading: true, error: '', data: [] })
    setSearch('')
    setMobileNavOpen(false)
    if (nextPage !== 'enrollment') setEnrollmentStatus('sve')
  }

  const openActivities = (child) => {
    setSelectedChildId(getId(child, 'dijete'))
    navigate('activities')
  }

  const refresh = () => {
    setPageState({ loading: true, error: '', data: null })
    if (page === 'activities') setActivities({ loading: true, error: '', data: [] })
    setRefreshKey((value) => value + 1)
  }

  const performDelete = async () => {
    const { type, record } = dialog
    const endpoint = {
      child: `/dijete/${getId(record, 'dijete')}`,
      group: `/grupa/${getId(record, 'grupa')}`,
      educator: `/vaspitac/${getId(record, 'vaspitac')}`,
      guardian: `/staratelji/${getId(record, 'staratelj')}`,
      activity: `/dijete/${encodeURIComponent(selectedActivityChildId)}/aktivnosti/${getId(record, 'aktivnost')}`,
    }[type]
    try {
      await api(endpoint, { method: 'DELETE', token: session.token })
      setDialog(null)
      showToast('Zapis je uspješno obrisan.')
      refresh()
    } catch (error) {
      showToast(error.message || 'Brisanje nije uspjelo.', 'error')
    }
  }

  const pageItems = navigation[session?.role] || []

  if (!session) {
    return <LoginScreen onLogin={(nextSession) => {
      localStorage.setItem('vrtic-session', JSON.stringify(nextSession))
      setSession(nextSession)
      setPage('dashboard')
      setPageState(emptyPage)
    }} />
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Zatvori navigaciju" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#pregled" onClick={(event) => { event.preventDefault(); navigate('dashboard') }}>
          <span className="brand-mark"><span className="brand-sun">✦</span><span className="brand-leaf" /></span>
          <span className="brand-copy"><strong>mali<span>svijet</span></strong><small>vrtićki dnevnik</small></span>
        </a>
        <div className="nav-caption">MENI</div>
        <nav className="main-nav" aria-label="Glavna navigacija">
          {pageItems.map((item) => (
            <button key={item.id} className={`nav-item ${page === item.id ? 'nav-item-active' : ''}`} onClick={() => navigate(item.id)}>
              <span className="nav-icon"><Icon name={item.icon} size={19} /></span>
              <span>{item.label}</span>
              {item.id === 'enrollment' && session.role === 'admin' && pageState.data?.requests?.length > 0 && <span className="nav-count">{pageState.data.requests.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="note-spark"><Icon name="spark" size={18} /></span>
            <strong>Svaki dan je nova prilika</strong>
            <span>za male korake i velike snove.</span>
            <i className="note-cloud cloud-one" /><i className="note-cloud cloud-two" />
          </div>
          <button className="profile-card" onClick={signOut}>
            <span className="avatar">{(session.user?.ime || session.user?.username || 'M').slice(0, 1).toUpperCase()}</span>
            <span className="profile-copy"><strong>{personName(session.user)}</strong><small>{roleName(session.role)}</small></span>
            <span className="logout-icon"><Icon name="logout" size={17} /></span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Otvori meni" onClick={() => setMobileNavOpen(true)}><Icon name="menu" /></button>
          <div className="breadcrumbs"><span>mali svijet</span><Icon name="chevron" size={14} /><strong>{pageTitles[page]}</strong></div>
          <div className="topbar-actions">
            <span className="today-label"><Icon name="calendar" size={16} />{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <button className="topbar-user" onClick={signOut} title="Odjavi se"><span className="avatar avatar-small">{(session.user?.ime || session.user?.username || 'M').slice(0, 1).toUpperCase()}</span><Icon name="logout" size={16} /></button>
          </div>
        </header>

        <div className="page-content">
          {pageState.loading ? <LoadingState /> : pageState.error ? <ErrorState message={pageState.error} onRetry={refresh} /> : (
            <>
              {page === 'dashboard' && <Dashboard data={pageState.data} role={session.role} onNavigate={navigate} onActivities={openActivities} />}
              {page === 'children' && <ChildrenPage
                data={Array.isArray(pageState.data) ? pageState.data : []}
                role={session.role}
                references={references}
                search={search}
                setSearch={setSearch}
                onActivities={openActivities}
                onCreate={() => setDialog({ mode: 'form', type: 'child', record: null })}
                onEdit={(record) => setDialog({ mode: 'form', type: 'child', record })}
                onView={(record) => setDialog({ mode: 'detail', type: 'child', record })}
                onDelete={(record) => setDialog({ mode: 'confirm', type: 'child', record })}
              />}
              {page === 'groups' && <GroupsPage
                data={pageState.data || { groups: [], children: [] }}
                role={session.role}
                references={references}
                search={search}
                setSearch={setSearch}
                onCreate={() => setDialog({ mode: 'form', type: 'group', record: null })}
                onEdit={(record) => setDialog({ mode: 'form', type: 'group', record })}
                onView={(record) => setDialog({ mode: 'detail', type: 'group', record })}
                onDelete={(record) => setDialog({ mode: 'confirm', type: 'group', record })}
              />}
              {page === 'educators' && <EducatorsPage
                data={pageState.data || []}
                references={references}
                search={search}
                setSearch={setSearch}
                onCreate={() => setDialog({ mode: 'form', type: 'educator', record: null })}
                onEdit={(record) => setDialog({ mode: 'form', type: 'educator', record })}
                onView={(record) => setDialog({ mode: 'detail', type: 'educator', record })}
                onDelete={(record) => setDialog({ mode: 'confirm', type: 'educator', record })}
              />}
              {page === 'guardians' && <GuardiansPage
                data={pageState.data || []}
                search={search}
                setSearch={setSearch}
                onCreate={() => setDialog({ mode: 'form', type: 'guardian', record: null })}
                onEdit={(record) => setDialog({ mode: 'form', type: 'guardian', record })}
                onView={(record) => setDialog({ mode: 'detail', type: 'guardian', record })}
                onDelete={(record) => setDialog({ mode: 'confirm', type: 'guardian', record })}
              />}
              {page === 'enrollment' && <EnrollmentPage
                data={pageState.data || []}
                role={session.role}
                groups={references.groups || []}
                status={enrollmentStatus}
                setStatus={setEnrollmentStatus}
                onCreate={() => setDialog({ mode: 'form', type: 'enrollment', record: null })}
                onReview={(record) => setDialog({ mode: 'review', type: 'enrollment', record })}
                onView={(record) => setDialog({ mode: 'detail', type: 'enrollment', record })}
              />}
              {page === 'activities' && <ActivitiesPage
                childRecords={Array.isArray(pageState.data) ? pageState.data : []}
                activities={activities}
                selectedChildId={selectedActivityChildId}
                onSelectChild={(id) => {
                  setActivities({ loading: true, error: '', data: [] })
                  setSelectedChildId(id)
                }}
                role={session.role}
                onCreate={() => setDialog({ mode: 'form', type: 'activity', record: null })}
                onEdit={(record) => setDialog({ mode: 'form', type: 'activity', record })}
                onDelete={(record) => setDialog({ mode: 'confirm', type: 'activity', record })}
              />}
            </>
          )}
        </div>
      </main>

      {dialog?.mode === 'form' && <FormDialog
        type={dialog.type}
        record={dialog.record}
        references={references}
        role={session.role}
        onClose={() => setDialog(null)}
        onSave={async (values) => {
          const { type, record } = dialog
          const idKey = { child: 'dijete', group: 'grupa', educator: 'vaspitac', guardian: 'staratelj', activity: 'aktivnost', enrollment: 'zahtjev_upisa' }[type]
          const id = getId(record, idKey)
          let endpoint
          let method
          if (type === 'enrollment') { endpoint = '/staratelj/zahtjevi'; method = 'POST' }
          else if (type === 'activity') { endpoint = `/dijete/${encodeURIComponent(selectedActivityChildId)}/aktivnosti${id ? `/${encodeURIComponent(id)}` : ''}`; method = id ? 'PUT' : 'POST' }
          else {
            endpoint = {
              child: '/dijete',
              group: '/grupa',
              educator: '/vaspitac',
              guardian: '/staratelji',
            }[type]
            method = 'POST'
            if (id) {
              endpoint += `/${encodeURIComponent(id)}`
              method = 'PUT'
            }
          }
          await api(endpoint, { method, token: session.token, body: values })
          setDialog(null)
          showToast(type === 'enrollment' ? 'Zahtjev je poslan.' : id ? 'Promjene su sačuvane.' : 'Novi zapis je dodan.')
          refresh()
        }}
      />}
      {dialog?.mode === 'review' && <ReviewDialog
        record={dialog.record}
        groups={references.groups || []}
        onClose={() => setDialog(null)}
        onSave={async (values) => {
          await api(`/upisi/${encodeURIComponent(getId(dialog.record, 'zahtjev_upisa'))}`, { method: 'PATCH', token: session.token, body: values })
          setDialog(null)
          showToast(values.status === 'odobren' ? 'Upis je odobren.' : 'Zahtjev je odbijen.')
          refresh()
        }}
      />}
      {dialog?.mode === 'detail' && <DetailDialog
        type={dialog.type}
        record={dialog.record}
        references={references}
        onClose={() => setDialog(null)}
        onActivities={dialog.type === 'child' ? () => { setDialog(null); openActivities(dialog.record) } : null}
      />}
      {dialog?.mode === 'confirm' && <ConfirmDialog
        title="Obrisati ovaj zapis?"
        message="Ova radnja se ne može poništiti. Da li ste sigurni da želite nastaviti?"
        onClose={() => setDialog(null)}
        onConfirm={performDelete}
      />}
      {toast && <div className={`toast toast-${toast.type}`} role="status"><span className="toast-icon"><Icon name={toast.type === 'error' ? 'close' : 'check'} size={17} /></span>{toast.message}</div>}
    </div>
  )
}

function LoginScreen({ onLogin }) {
  const [role, setRole] = useState('admin')
  const [registering, setRegistering] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      const endpoint = registering ? '/staratelj/register' : roleOptions.find((item) => item.id === role).login
      const result = await api(endpoint, { method: 'POST', body: values })
      const account = result.admin || result.vaspitac || result.staratelj || {}
      onLogin({
        token: result.token,
        role: result.role,
        user: { ...account, ime: account.ime || (role === 'admin' ? 'Administracija' : undefined) },
      })
    } catch (requestError) {
      setError(requestError.message || 'Prijava nije uspjela. Pokušajte ponovo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-art">
        <div className="auth-art-top"><span className="brand-mark"><span className="brand-sun">✦</span><span className="brand-leaf" /></span><strong>mali<span>svijet</span></strong></div>
        <div className="art-copy">
          <span className="eyebrow"><Icon name="spark" size={15} /> MJESTO ZA RAST</span>
          <h1>Veliki dani počinju <em>malim koracima.</em></h1>
          <p>Jednostavniji i topliji način da brinemo o onome što je najvažnije.</p>
        </div>
        <div className="art-illustration" aria-hidden="true">
          <div className="art-sun" /><div className="art-cloud"><i /><i /><i /></div>
          <div className="art-rainbow"><span /><span /><span /><span /></div>
          <div className="art-pot"><i /><i /><i /><i /></div>
          <div className="art-star star-a">✦</div><div className="art-star star-b">✧</div>
          <div className="art-caption">Rastemo zajedno <span>♡</span></div>
        </div>
        <div className="art-footer"><span>Njegujemo radoznalost.</span><span>Čuvamo svaki trenutak.</span></div>
      </div>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand"><span className="brand-mark"><span className="brand-sun">✦</span><span className="brand-leaf" /></span><strong>mali<span>svijet</span></strong></div>
          <span className="auth-kicker">{registering ? 'DOBRO DOŠLI U NAŠU PORODICU' : 'DOBRO DOŠLI NAZAD'}</span>
          <h2>{registering ? 'Kreirajte roditeljski račun' : 'Prijavite se u svoj svijet'}</h2>
          <p className="auth-subtitle">{registering ? 'Nakon registracije možete poslati zahtjev za upis.' : 'Vaš mali kutak za velike dječije priče.'}</p>

          {!registering && <div className="role-tabs" role="tablist" aria-label="Vrsta naloga">
            {roleOptions.map((item) => <button key={item.id} type="button" className={role === item.id ? 'role-tab active' : 'role-tab'} onClick={() => { setRole(item.id); setError('') }}>{item.label}</button>)}
          </div>}

          <form className="auth-form" onSubmit={submit}>
            {registering && <>
              <div className="form-grid">
                <Field label="Ime" name="ime" required maxLength={255} />
                <Field label="Prezime" name="prezime" required maxLength={255} />
              </div>
              <Field label="Kontakt telefon" name="kontakt" maxLength={255} />
              <Field label="Adresa" name="adresa" maxLength={255} />
            </>}
            <Field label="Korisničko ime" name="username" required autoComplete="username" />
            <Field label="Lozinka" name="password" type="password" required minLength={registering ? 6 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} />
            {error && <div className="form-alert" role="alert">{error}</div>}
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>
              {busy ? <><span className="spinner spinner-light" /> Molimo sačekajte...</> : <>{registering ? 'Kreiraj račun' : 'Prijavi se'} <Icon name="arrow" size={18} /></>}
            </button>
          </form>

          <div className="auth-switch">
            {role === 'staratelj' || registering ? (
              <span>{registering ? 'Već imate račun?' : 'Novi ste u našem vrtiću?'} <button type="button" onClick={() => { setRegistering(!registering); setError('') }}>{registering ? 'Prijavite se' : 'Registrujte se'}</button></span>
            ) : <span>Za roditeljski račun odaberite karticu „Roditelj”.</span>}
          </div>
          <p className="auth-privacy">Vaši podaci su zaštićeni i dostupni samo ovlaštenim korisnicima.</p>
        </div>
      </section>
    </main>
  )
}

function Field({ label, name, type = 'text', value, onChange, required, maxLength, minLength, options, placeholder, error, rows, min, autoComplete }) {
  const common = {
    id: name,
    name,
    required,
    maxLength,
    minLength,
    value,
    onChange,
    placeholder: placeholder || '',
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${name}-error` : undefined,
  }
  return (
    <label className={`form-field ${error ? 'field-error' : ''}`} htmlFor={name}>
      <span className="field-label">{label}{required && <i> *</i>}</span>
      {options ? <select {...common}><option value="">Odaberite...</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
        : rows ? <textarea {...common} rows={rows} />
          : <input {...common} type={type} min={min} autoComplete={autoComplete} />}
      {error && <small className="field-error-text" id={`${name}-error`}>{error}</small>}
    </label>
  )
}

function LoadingState() {
  return <div className="loading-state"><span className="spinner" /><strong>Pripremamo vaš pregled...</strong><span>Učitavamo podatke iz vrtića.</span></div>
}

function ErrorState({ message, onRetry }) {
  return <div className="error-state"><div className="error-mark">!</div><h2>Ne možemo učitati podatke</h2><p>{message}</p><button className="button button-soft" onClick={onRetry}>Pokušaj ponovo</button></div>
}

function SectionHeading({ eyebrow, title, description, action }) {
  return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

function Dashboard({ data, role, onNavigate, onActivities }) {
  if (!data) return <ErrorState message="Nema dostupnih podataka za ovaj pregled." onRetry={() => window.location.reload()} />
  const greeting = role === 'admin' ? 'Dobro došli' : `Zdravo, ${data.profile?.ime || data.profile?.username || ''}`
  const childCount = data.children?.length || 0
  const pendingCount = data.requests?.filter((item) => item.status === 'na_cekanju').length || 0

  return (
    <div className="dashboard-page">
      <section className="welcome-banner">
        <div className="welcome-content"><span className="eyebrow"><Icon name="spark" size={15} /> vaš vrtićki prostor</span><h1>{greeting} <span className="wave">✦</span></h1><p>Ovdje vas čekaju sve važne stvari iz vašeg vrtićkog dana.</p>
          {role === 'staratelj' && <button className="button button-light" onClick={() => onNavigate('enrollment')}>Pošalji zahtjev za upis <Icon name="arrow" size={16} /></button>}
        </div>
        <div className="welcome-decoration" aria-hidden="true"><div className="welcome-orbit orbit-one" /><div className="welcome-orbit orbit-two" /><span>✿</span><i>✦</i><b>♡</b></div>
        <div className="welcome-bottom-line" />
      </section>

      {role === 'admin' && <>
        <div className="stats-grid">
          <StatCard label="Upisana djeca" value={data.children.length} note="trenutno u evidenciji" icon="children" tone="blue" onClick={() => onNavigate('children')} />
          <StatCard label="Aktivne grupe" value={data.groups.length} note="organizovanih grupa" icon="group" tone="green" onClick={() => onNavigate('groups')} />
          <StatCard label="Vaspitači" value={data.educators.length} note="članova stručnog tima" icon="educator" tone="peach" onClick={() => onNavigate('educators')} />
          <StatCard label="Zahtjevi na čekanju" value={pendingCount} note="čeka vašu pažnju" icon="enrollment" tone="lavender" onClick={() => onNavigate('enrollment')} />
        </div>
        <div className="dashboard-columns">
          <section className="content-card group-summary">
            <div className="card-heading"><div><span className="eyebrow">MALI TIMOVI</span><h2>Naše grupe</h2></div><button className="text-button" onClick={() => onNavigate('groups')}>Sve grupe <Icon name="arrow" size={15} /></button></div>
            {data.groups.length ? <div className="group-summary-list">{data.groups.slice(0, 4).map((group, index) => {
              const enrolled = data.children.filter((child) => child.grupa_id === getId(group, 'grupa')).length
              return <div className="group-summary-row" key={getId(group, 'grupa')}><span className={`group-dot group-dot-${index % 4}`}><Icon name="group" size={17} /></span><span className="summary-group-copy"><strong>{group.naziv_grupe || 'Grupa bez naziva'}</strong><small>{group.uzrast || 'Uzrast nije naveden'}</small></span><span className="summary-count">{enrolled}<small> / {group.max_br_clanova ?? '—'}</small></span><span className="mini-progress"><i style={{ width: `${group.max_br_clanova > 0 ? Math.min(100, (enrolled / group.max_br_clanova) * 100) : 0}%` }} /></span></div>
            })}</div> : <EmptyState title="Još nema grupa" text="Dodajte prvu grupu da biste organizovali djecu." />}
          </section>
          <section className="content-card request-summary">
            <div className="card-heading"><div><span className="eyebrow">POTREBNA PAŽNJA</span><h2>Novi zahtjevi</h2></div><button className="text-button" onClick={() => onNavigate('enrollment')}>Pregledaj <Icon name="arrow" size={15} /></button></div>
            {data.requests.length ? <div className="request-summary-list">{data.requests.slice(0, 4).map((request) => <button className="request-summary-row" key={getId(request, 'zahtjev_upisa')} onClick={() => onNavigate('enrollment')}><span className="request-avatar">{request.ime?.slice(0, 1) || 'D'}</span><span className="summary-group-copy"><strong>{personName(request)}</strong><small>Zahtjev za upis · {formatDate(request.createdAt)}</small></span><Icon name="chevron" size={17} /></button>)}</div> : <EmptyState title="Sve je pregledano" text="Trenutno nema zahtjeva na čekanju." />}
          </section>
        </div>
        <div className="dashboard-footer-note"><span className="footer-note-icon">✿</span><span><strong>Velike stvari počinju malom pažnjom.</strong><small>Hvala što svaki dan stvarate sigurno i radosno mjesto za djecu.</small></span></div>
      </>}

      {role === 'vaspitac' && <>
        <div className="stats-grid stats-grid-three">
          <StatCard label="Djeca u grupi" value={childCount} note="upisanih mališana" icon="children" tone="blue" onClick={() => onNavigate('children')} />
          <StatCard label="Moja grupa" value={data.profile?.grupa?.naziv_grupe || 'Nije dodijeljena'} note={data.profile?.grupa?.uzrast || 'Obratite se administratoru'} icon="group" tone="green" onClick={() => onNavigate('groups')} />
          <StatCard label="Dnevnik aktivnosti" value="Otvori" note="zabilježi dječiji dan" icon="activity" tone="peach" onClick={() => childCount ? onActivities(data.children[0]) : onNavigate('activities')} />
        </div>
        <section className="content-card welcome-list-card"><div className="card-heading"><div><span className="eyebrow">MOJI MALI ISTRAŽIVAČI</span><h2>Djeca u grupi</h2></div><button className="text-button" onClick={() => onNavigate('children')}>Sva djeca <Icon name="arrow" size={15} /></button></div>
          {childCount ? <div className="child-quick-list">{data.children.slice(0, 5).map((child, index) => <button className="child-quick-row" key={getId(child, 'dijete')} onClick={() => onActivities(child)}><span className={`child-avatar child-avatar-${index % 5}`}>{child.ime?.slice(0, 1)}{child.prezime?.slice(0, 1)}</span><span><strong>{personName(child)}</strong><small>{ageFromDate(child.datum_rodjenja) || 'Uzrast nije naveden'}</small></span><span className="row-action">Otvori dnevnik <Icon name="arrow" size={14} /></span></button>)}</div> : <EmptyState title="Grupa još nema djece" text="Djeca će se prikazati ovdje nakon upisa." />}
        </section>
      </>}

      {role === 'staratelj' && <>
        <div className="stats-grid stats-grid-three">
          <StatCard label="Moja djeca" value={childCount} note="upisanih u vrtić" icon="children" tone="blue" onClick={() => onNavigate('children')} />
          <StatCard label="Zahtjevi na čekanju" value={pendingCount} note="u procesu pregleda" icon="enrollment" tone="lavender" onClick={() => onNavigate('enrollment')} />
          <StatCard label="Novi upis" value="Počni" note="pošalji zahtjev za dijete" icon="plus" tone="peach" onClick={() => onNavigate('enrollment')} />
        </div>
        <div className="dashboard-columns">
          <section className="content-card welcome-list-card"><div className="card-heading"><div><span className="eyebrow">MOJA PORODICA</span><h2>Djeca u vrtiću</h2></div><button className="text-button" onClick={() => onNavigate('children')}>Detalji <Icon name="arrow" size={15} /></button></div>
            {childCount ? <div className="child-quick-list">{data.children.slice(0, 4).map((child, index) => <button className="child-quick-row" key={getId(child, 'dijete')} onClick={() => onActivities(child)}><span className={`child-avatar child-avatar-${index % 5}`}>{child.ime?.slice(0, 1)}{child.prezime?.slice(0, 1)}</span><span><strong>{personName(child)}</strong><small>{ageFromDate(child.datum_rodjenja) || 'Uzrast nije naveden'} · {child.grupa_id ? 'Dodijeljena grupa' : 'Grupa nije navedena'}</small></span><span className="row-action">Dnevnik <Icon name="arrow" size={14} /></span></button>)}</div> : <EmptyState title="Još nema upisane djece" text="Pošaljite zahtjev za upis i pratite njegov status." action={<button className="button button-primary button-small" onClick={() => onNavigate('enrollment')}>Pošalji zahtjev</button>} />}
          </section>
          <section className="content-card request-summary"><div className="card-heading"><div><span className="eyebrow">PRAĆENJE UPISA</span><h2>Moji zahtjevi</h2></div><button className="text-button" onClick={() => onNavigate('enrollment')}>Svi zahtjevi <Icon name="arrow" size={15} /></button></div>
            {data.requests.length ? <div className="request-summary-list">{data.requests.slice(0, 4).map((request) => <div className="request-summary-row" key={getId(request, 'zahtjev_upisa')}><span className="request-avatar">{request.ime?.slice(0, 1) || 'D'}</span><span className="summary-group-copy"><strong>{personName(request)}</strong><small>Poslano {formatDate(request.createdAt)}</small></span><StatusBadge status={request.status} /></div>)}</div> : <EmptyState title="Nema zahtjeva" text="Kada pošaljete zahtjev, njegov status će se prikazati ovdje." />}
          </section>
        </div>
      </>}
    </div>
  )
}

function StatCard({ label, value, note, icon, tone, onClick }) {
  return <button className={`stat-card stat-${tone}`} onClick={onClick}><span className="stat-top"><span>{label}</span><i><Icon name={icon} size={19} /></i></span><strong className="stat-value">{value}</strong><span className="stat-note">{note}</span><span className="stat-corner"><Icon name="arrow" size={15} /></span></button>
}

function EmptyState({ title, text, action }) {
  return <div className="empty-state"><span className="empty-flower">✿</span><strong>{title}</strong><p>{text}</p>{action}</div>
}

function StatusBadge({ status }) {
  const labels = { na_cekanju: 'Na čekanju', odobren: 'Odobren', odbijen: 'Odbijen', prisutan: 'Prisutan', odsutan: 'Odsutan', opravdano: 'Opravdano' }
  return <span className={`status-badge status-${status || 'unknown'}`}><i />{labels[status] || status || '—'}</span>
}

function PageToolbar({ search, setSearch, placeholder = 'Pretraži...' }) {
  return <label className="search-box"><Icon name="search" size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={placeholder} /><span className="search-shortcut">⌘ K</span></label>
}

function PageActions({ label, onClick }) {
  return <button className="button button-primary" onClick={onClick}><Icon name="plus" size={17} />{label}</button>
}

function ChildrenPage({ data, role, references, search, setSearch, onActivities, onCreate, onEdit, onView, onDelete }) {
  const [pageNumber, setPageNumber] = useState(1)
  const [sortBy, setSortBy] = useState('name')
  const filtered = useMemo(() => data.filter((child) => `${personName(child)} ${child.adresa || ''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())), [data, search])
  const sorted = useMemo(() => [...filtered].sort((first, second) => {
    if (sortBy === 'youngest') return new Date(second.datum_rodjenja || 0) - new Date(first.datum_rodjenja || 0)
    if (sortBy === 'oldest') return new Date(first.datum_rodjenja || 0) - new Date(second.datum_rodjenja || 0)
    return personName(first).localeCompare(personName(second), 'bs')
  }), [filtered, sortBy])
  const pageSize = 8
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPage = Math.min(pageNumber, pageCount)
  const visible = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  return <>
    <SectionHeading eyebrow="NAŠI MALI LJUDI" title={role === 'staratelj' ? 'Moja djeca' : role === 'vaspitac' ? 'Djeca u mojoj grupi' : 'Sva djeca'} description="Važne informacije o djeci, na jednom pažljivo čuvanom mjestu." action={role === 'admin' ? <PageActions label="Dodaj dijete" onClick={onCreate} /> : null} />
    <div className="toolbar-row"><PageToolbar search={search} setSearch={setSearch} placeholder="Pretraži po imenu ili adresi" /><label className="filter-select sort-select"><span>Sortiraj:</span><select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="name">Ime</option><option value="youngest">Najmlađi</option><option value="oldest">Najstariji</option></select></label><span className="result-count">{filtered.length} {filtered.length === 1 ? 'dijete' : 'djece'}</span></div>
    {visible.length ? <div className="children-grid">{visible.map((child, index) => <ChildCard key={getId(child, 'dijete')} child={child} index={index} role={role} references={references} onActivities={onActivities} onEdit={onEdit} onView={onView} onDelete={onDelete} />)}</div> : <EmptyState title={search ? 'Nema rezultata' : 'Još nema djece'} text={search ? 'Pokušajte promijeniti unos za pretragu.' : 'Djeca će se pojaviti ovdje kada budu dodana u evidenciju.'} action={!search && role === 'admin' ? <button className="button button-primary button-small" onClick={onCreate}>Dodaj prvo dijete</button> : null} />}
    {sorted.length > pageSize && <Pagination page={currentPage} count={pageCount} onChange={setPageNumber} />}
  </>
}

function ChildCard({ child, index, role, references, onActivities, onEdit, onView, onDelete }) {
  const guardian = references.guardians?.find((item) => getId(item, 'staratelj') === child.staratelj_id)
  const group = references.groups?.find((item) => getId(item, 'grupa') === child.grupa_id)
  return <article className={`child-card child-card-${index % 4}`}>
    <div className="child-card-top"><span className={`child-avatar child-avatar-${index % 5}`}>{child.ime?.slice(0, 1)}{child.prezime?.slice(0, 1)}</span><StatusBadge status={child.upis_status} /><button className="icon-button child-more" title="Detalji" onClick={() => onView(child)}><Icon name="eye" size={17} /></button></div>
    <h3>{personName(child)}</h3><span className="child-age">{ageFromDate(child.datum_rodjenja) || 'Datum rođenja nije naveden'}{child.datum_rodjenja && ` · ${formatDate(child.datum_rodjenja)}`}</span>
    <div className="child-info-list"><span><i className="info-dot dot-group" />{group?.naziv_grupe || (child.grupa_id ? 'Dodijeljena grupa' : 'Grupa nije dodijeljena')}</span><span><i className="info-dot dot-guardian" />{guardian ? personName(guardian) : child.staratelj_id ? 'Roditelj evidentiran' : 'Roditelj nije naveden'}</span></div>
    <div className="child-card-actions"><button className="button button-soft button-small" onClick={() => onActivities(child)}><Icon name="activity" size={15} />Dnevnik</button>{role === 'admin' && <div className="row-tools"><button className="icon-button" title="Uredi" onClick={() => onEdit(child)}><Icon name="edit" size={16} /></button><button className="icon-button danger-icon" title="Obriši" onClick={() => onDelete(child)}><Icon name="trash" size={16} /></button></div>}</div>
  </article>
}

function Pagination({ page, count, onChange }) {
  return <div className="pagination"><span>Stranica {page} od {count}</span><div><button className="icon-button" disabled={page <= 1} aria-label="Prethodna stranica" onClick={() => onChange(page - 1)}><span className="arrow-back">‹</span></button><button className="icon-button" disabled={page >= count} aria-label="Sljedeća stranica" onClick={() => onChange(page + 1)}><Icon name="chevron" size={17} /></button></div></div>
}

function GroupsPage({ data, role, references, search, setSearch, onCreate, onEdit, onView, onDelete }) {
  const groups = data.groups || []
  const children = data.children || []
  const filtered = groups.filter((group) => `${group.naziv_grupe || ''} ${group.uzrast || ''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
  return <>
    <SectionHeading eyebrow="UČIMO I RASTEMO ZAJEDNO" title={role === 'admin' ? 'Vrtićke grupe' : 'Grupe'} description="Pregled grupa, kapaciteta i njihovih malih članova." action={role === 'admin' ? <PageActions label="Dodaj grupu" onClick={onCreate} /> : null} />
    <div className="toolbar-row"><PageToolbar search={search} setSearch={setSearch} placeholder="Pretraži grupe..." /><span className="result-count">{filtered.length} grupa</span></div>
    {filtered.length ? <div className="groups-grid">{filtered.map((group, index) => {
      const groupId = getId(group, 'grupa')
      const members = children.filter((child) => child.grupa_id === groupId)
      const educator = group.vaspitac || references.educators?.find((item) => getId(item, 'vaspitac') === group.vaspitac_id)
      const capacity = Number(group.max_br_clanova) || 0
      const percent = capacity ? Math.min(100, (members.length / capacity) * 100) : 0
      return <article className={`group-card group-card-${index % 4}`} key={groupId}>
        <div className="group-card-head"><span className={`group-icon group-dot-${index % 4}`}><Icon name="group" size={21} /></span><div className="row-tools"><button className="icon-button" title="Detalji" onClick={() => onView({ ...group, _memberCount: members.length, _educatorName: educator ? personName(educator) : 'Nije dodijeljen' })}><Icon name="eye" size={16} /></button>{role === 'admin' && <><button className="icon-button" title="Uredi" onClick={() => onEdit(group)}><Icon name="edit" size={16} /></button><button className="icon-button danger-icon" title="Obriši" onClick={() => onDelete(group)}><Icon name="trash" size={16} /></button></>}</div></div>
        <h3>{group.naziv_grupe || 'Grupa bez naziva'}</h3><p className="group-age-label">{group.uzrast || 'Uzrast nije naveden'}</p>
        <div className="group-metrics"><span><strong>{members.length}</strong><small>djece</small></span><span className="group-divider" /><span><strong>{capacity || '—'}</strong><small>kapacitet</small></span><span className="group-educator"><Icon name="educator" size={15} />{educator ? personName(educator) : 'Bez vaspitača'}</span></div>
        <div className="capacity-track"><span style={{ width: `${percent}%` }} /></div>
      </article>
    })}</div> : <EmptyState title={search ? 'Nema pronađenih grupa' : 'Još nema grupa'} text={search ? 'Pokušajte drugačiju pretragu.' : 'Dodajte prvu grupu kako biste počeli organizovati vrtić.'} action={role === 'admin' && !search ? <button className="button button-primary button-small" onClick={onCreate}>Dodaj prvu grupu</button> : null} />}
  </>
}

function EducatorsPage({ data, references, search, setSearch, onCreate, onEdit, onView, onDelete }) {
  const filtered = data.filter((educator) => `${personName(educator)} ${educator.username || ''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
  return <>
    <SectionHeading eyebrow="NAŠ STRUČNI TIM" title="Vaspitači" description="Upoznajte ljude koji svaki dan čine posebnim." action={<PageActions label="Dodaj vaspitača" onClick={onCreate} />} />
    <div className="toolbar-row"><PageToolbar search={search} setSearch={setSearch} placeholder="Pretraži vaspitače..." /><span className="result-count">{filtered.length} vaspitača</span></div>
    {filtered.length ? <div className="people-grid">{filtered.map((educator, index) => {
      const group = references.groups?.find((item) => getId(item, 'grupa') === educator.grupa_id)
      return <article className="person-card" key={getId(educator, 'vaspitac')}><div className={`person-avatar person-avatar-${index % 5}`}>{educator.ime?.slice(0, 1)}{educator.prezime?.slice(0, 1)}</div><div className="person-card-tools"><button className="icon-button" title="Detalji" onClick={() => onView(educator)}><Icon name="eye" size={16} /></button><button className="icon-button" title="Uredi" onClick={() => onEdit(educator)}><Icon name="edit" size={16} /></button><button className="icon-button danger-icon" title="Obriši" onClick={() => onDelete(educator)}><Icon name="trash" size={16} /></button></div><h3>{personName(educator)}</h3><p>@{educator.username || 'bez korisničkog imena'}</p><div className="person-card-meta"><span className="status-dot" />{educator.statuss || 'radi'}<span className="person-meta-divider">·</span><span>{group?.naziv_grupe || (educator.grupa_id ? 'Dodijeljena grupa' : 'Bez grupe')}</span></div></article>
    })}</div> : <EmptyState title={search ? 'Nema pronađenih vaspitača' : 'Još nema vaspitača'} text={search ? 'Pokušajte drugačiju pretragu.' : 'Dodajte članove stručnog tima.'} action={!search ? <button className="button button-primary button-small" onClick={onCreate}>Dodaj vaspitača</button> : null} />}
  </>
}

function GuardiansPage({ data, search, setSearch, onCreate, onEdit, onView, onDelete }) {
  const filtered = data.filter((guardian) => `${personName(guardian)} ${guardian.username || ''} ${guardian.kontakt || ''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
  return <>
    <SectionHeading eyebrow="PORODICE NAŠEG VRTIĆA" title="Roditelji i staratelji" description="Upravljajte roditeljskim kontaktima i korisničkim računima." action={<PageActions label="Dodaj roditelja" onClick={onCreate} />} />
    <div className="toolbar-row"><PageToolbar search={search} setSearch={setSearch} placeholder="Pretraži ime, korisničko ime ili kontakt" /><span className="result-count">{filtered.length} roditelja</span></div>
    {filtered.length ? <div className="table-card"><div className="table-scroll"><table><thead><tr><th>RODITELJ</th><th>KONTAKT</th><th>ADRESA</th><th>KORISNIČKO IME</th><th>STATUS</th><th /></tr></thead><tbody>{filtered.map((guardian, index) => <tr key={getId(guardian, 'staratelj')}><td><span className={`table-person-avatar child-avatar-${index % 5}`}>{guardian.ime?.slice(0, 1)}{guardian.prezime?.slice(0, 1)}</span><strong>{personName(guardian)}</strong></td><td>{guardian.kontakt || '—'}</td><td>{guardian.adresa || '—'}</td><td>@{guardian.username || '—'}</td><td>{guardian.status ?? '—'}</td><td><div className="row-tools"><button className="icon-button" title="Detalji" onClick={() => onView(guardian)}><Icon name="eye" size={16} /></button><button className="icon-button" title="Uredi" onClick={() => onEdit(guardian)}><Icon name="edit" size={16} /></button><button className="icon-button danger-icon" title="Obriši" onClick={() => onDelete(guardian)}><Icon name="trash" size={16} /></button></div></td></tr>)}</tbody></table></div></div> : <EmptyState title={search ? 'Nema pronađenih roditelja' : 'Još nema roditelja'} text={search ? 'Pokušajte drugačiju pretragu.' : 'Dodajte roditelja kako biste povezali dijete sa porodicom.'} action={!search ? <button className="button button-primary button-small" onClick={onCreate}>Dodaj roditelja</button> : null} />}
  </>
}

function EnrollmentPage({ data, role, groups, status, setStatus, onCreate, onReview, onView }) {
  return <>
    <SectionHeading eyebrow={role === 'admin' ? 'NOVA POGLAVLJA POČINJU OVDJE' : 'VAŠI ZAHTJEVI'} title={role === 'admin' ? 'Zahtjevi za upis' : 'Zahtjevi za upis'} description={role === 'admin' ? 'Pregledajte prijave i pomozite porodicama da naprave prvi korak.' : 'Pratite status prijava i pošaljite zahtjev za novo dijete.'} action={role === 'staratelj' ? <PageActions label="Novi zahtjev" onClick={onCreate} /> : null} />
    {role === 'admin' && <div className="toolbar-row"><label className="filter-select"><span>Prikaži:</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="sve">Svi zahtjevi</option><option value="na_cekanju">Na čekanju</option><option value="odobren">Odobreni</option><option value="odbijen">Odbijeni</option></select></label><span className="result-count">{data.length} zahtjeva</span></div>}
    {data.length ? <div className="enrollment-list">{data.map((request, index) => {
      const group = groups.find((item) => getId(item, 'grupa') === request.grupa_id)
      return <article className="enrollment-card" key={getId(request, 'zahtjev_upisa')}><div className={`enrollment-avatar child-avatar-${index % 5}`}>{request.ime?.slice(0, 1)}{request.prezime?.slice(0, 1)}</div><div className="enrollment-main"><div className="enrollment-title-row"><h3>{personName(request)}</h3><StatusBadge status={request.status} /></div><div className="enrollment-meta"><span><Icon name="calendar" size={15} />Rođen/a {formatDate(request.datum_rodjenja)}</span><span>Podneseno {formatDate(request.createdAt)}</span>{group && <span>{group.naziv_grupe}</span>}</div><p className="enrollment-address">{request.adresa}{request.kontakt_roditelja && <span> · {request.kontakt_roditelja}</span>}</p>{request.razlog_odbijanja && <p className="rejection-reason"><strong>Razlog:</strong> {request.razlog_odbijanja}</p>}</div><div className="enrollment-actions">{role === 'admin' && request.status === 'na_cekanju' ? <button className="button button-primary button-small" onClick={() => onReview(request)}>Pregledaj zahtjev <Icon name="arrow" size={15} /></button> : <button className="button button-soft button-small" onClick={() => onView(request)}><Icon name="eye" size={15} />Detalji</button>}</div></article>
    })}</div> : <EmptyState title={role === 'admin' ? 'Nema zahtjeva za odabrani status' : 'Još nema zahtjeva'} text={role === 'admin' ? 'Kada stignu nove prijave, pojavit će se ovdje.' : 'Pošaljite zahtjev za upis i pratite ga na ovom mjestu.'} action={role === 'staratelj' ? <button className="button button-primary button-small" onClick={onCreate}>Pošalji zahtjev</button> : null} />}
  </>
}

function ActivitiesPage({ childRecords, activities, selectedChildId, onSelectChild, role, onCreate, onEdit, onDelete }) {
  const selectedChild = childRecords.find((child) => getId(child, 'dijete') === selectedChildId)
  const canWrite = role === 'admin' || role === 'vaspitac'
  return <>
    <SectionHeading eyebrow="MALI TRENUTCI, VELIKE USPOMENE" title="Dnevnik aktivnosti" description="Bilješke o prisustvu, dnevnim aktivnostima i napretku djece." />
    {childRecords.length ? <>
      <div className="activity-toolbar"><div className="child-selector-wrap"><span>Odaberite dijete</span><select value={selectedChildId} onChange={(event) => onSelectChild(event.target.value)}>{childRecords.map((child) => <option value={getId(child, 'dijete')} key={getId(child, 'dijete')}>{personName(child)}</option>)}</select></div>{canWrite && selectedChildId && <button className="button button-primary" onClick={onCreate}><Icon name="plus" size={17} />Dodaj zapis</button>}</div>
      {activities.loading ? <LoadingState /> : activities.error ? <ErrorState message={activities.error} onRetry={() => window.location.reload()} /> : activities.data.length ? <div className="timeline">{activities.data.map((activity, index) => <article className="activity-card" key={getId(activity, 'aktivnost')}><div className={`timeline-marker timeline-marker-${index % 4}`}><Icon name="activity" size={17} /></div><div className="activity-card-content"><div className="activity-card-heading"><div><span className="activity-date">{formatDate(activity.datum)}</span><h3>{personName(selectedChild)}</h3></div><div className="activity-card-actions">{activity.prisustvo && <StatusBadge status={activity.prisustvo} />}{canWrite && <><button className="icon-button" title="Uredi zapis" onClick={() => onEdit(activity)}><Icon name="edit" size={16} /></button>{role === 'admin' && <button className="icon-button danger-icon" title="Obriši zapis" onClick={() => onDelete(activity)}><Icon name="trash" size={16} /></button>}</>}</div></div><div className="activity-note-grid">{activity.dnevne_aktivnosti && <ActivityNote label="Dnevne aktivnosti" value={activity.dnevne_aktivnosti} />}{activity.napredak && <ActivityNote label="Napredak" value={activity.napredak} />}{activity.napomene && <ActivityNote label="Napomene" value={activity.napomene} />}</div></div></article>)}</div> : <EmptyState title="Dnevnik još čeka prvu priču" text="Ovdje će se prikazati zabilježene aktivnosti i prisustvo." action={canWrite ? <button className="button button-primary button-small" onClick={onCreate}>Dodaj prvi zapis</button> : null} />}
    </> : <EmptyState title="Nema djece za prikaz" text="Kada dijete bude upisano, njegov dnevnik aktivnosti će biti dostupan ovdje." />}
  </>
}

function ActivityNote({ label, value }) {
  return <div className="activity-note"><strong>{label}</strong><p>{value}</p></div>
}

const childFields = (record, references) => [
  { name: 'ime', label: 'Ime', required: true, maxLength: 255 },
  { name: 'prezime', label: 'Prezime', required: true, maxLength: 255 },
  { name: 'datum_rodjenja', label: 'Datum rođenja', type: 'date', required: true },
  { name: 'pol', label: 'Pol', maxLength: 100 },
  { name: 'adresa', label: 'Adresa', maxLength: 500 },
  { name: 'zdravstvene_napomene', label: 'Zdravstvene napomene', rows: 3, maxLength: 2000 },
  { name: 'staratelj_id', label: 'Roditelj / staratelj', type: 'select', required: !record, options: references.guardians?.map((item) => ({ value: getId(item, 'staratelj'), label: `${personName(item)} · ${item.username || ''}` })) || [] },
  { name: 'grupa_id', label: 'Grupa', type: 'select', required: !record, options: references.groups?.map((item) => ({ value: getId(item, 'grupa'), label: item.naziv_grupe || 'Grupa' })) || [] },
]

function fieldsFor(type, record, references) {
  if (type === 'child') return childFields(record, references)
  if (type === 'group') return [
    { name: 'naziv_grupe', label: 'Naziv grupe', required: true, maxLength: 255 },
    { name: 'uzrast', label: 'Uzrast', maxLength: 100, placeholder: 'npr. 3–4 godine' },
    { name: 'max_br_clanova', label: 'Kapacitet grupe', type: 'number', min: 1 },
    { name: 'status', label: 'Status', type: 'number', min: 0 },
    { name: 'vaspitac_id', label: 'Vaspitač', type: 'select', options: [{ value: 'null', label: 'Bez dodijeljenog vaspitača' }, ...(references.educators || []).map((item) => ({ value: getId(item, 'vaspitac'), label: personName(item) }))] },
  ]
  if (type === 'educator') return [
    { name: 'ime', label: 'Ime', required: true, maxLength: 255 },
    { name: 'prezime', label: 'Prezime', required: true, maxLength: 255 },
    { name: 'username', label: 'Korisničko ime', required: true, maxLength: 255 },
    { name: 'password', label: record ? 'Nova lozinka (opcionalno)' : 'Privremena lozinka', type: 'password', required: !record, minLength: 6 },
    ...(!record ? [{ name: 'grupa_id', label: 'Početna grupa (opcionalno)', type: 'select', options: [{ value: 'null', label: 'Bez grupe' }, ...(references.groups || []).map((item) => ({ value: getId(item, 'grupa'), label: item.naziv_grupe }))] }] : []),
    { name: 'statuss', label: 'Radni status', maxLength: 100 },
    { name: 'status', label: 'Status naloga', type: 'number', min: 0 },
  ]
  if (type === 'guardian') return [
    { name: 'ime', label: 'Ime', required: true, maxLength: 255 },
    { name: 'prezime', label: 'Prezime', required: true, maxLength: 255 },
    { name: 'kontakt', label: 'Kontakt telefon', maxLength: 255 },
    { name: 'adresa', label: 'Adresa', maxLength: 255 },
    { name: 'username', label: 'Korisničko ime', required: true, maxLength: 255 },
    { name: 'password', label: record ? 'Nova lozinka (opcionalno)' : 'Privremena lozinka', type: 'password', required: !record, minLength: 6 },
    { name: 'status', label: 'Status naloga', type: 'number', min: 0 },
  ]
  if (type === 'enrollment') return [
    { name: 'ime', label: 'Ime djeteta', required: true, maxLength: 255 },
    { name: 'prezime', label: 'Prezime djeteta', required: true, maxLength: 255 },
    { name: 'datum_rodjenja', label: 'Datum rođenja', type: 'date', required: true },
    { name: 'pol', label: 'Pol', maxLength: 100 },
    { name: 'adresa', label: 'Adresa stanovanja', required: true, maxLength: 500 },
    { name: 'zdravstvene_napomene', label: 'Zdravstvene napomene', rows: 3, maxLength: 2000 },
    { name: 'kontakt_roditelja', label: 'Kontakt telefon roditelja', required: true, maxLength: 255 },
  ]
  if (type === 'activity') return [
    { name: 'datum', label: 'Datum', type: 'date', required: true },
    { name: 'prisustvo', label: 'Prisustvo', type: 'select', options: [{ value: 'prisutan', label: 'Prisutan/na' }, { value: 'odsutan', label: 'Odsutan/na' }, { value: 'opravdano', label: 'Opravdano odsustvo' }] },
    { name: 'dnevne_aktivnosti', label: 'Dnevne aktivnosti', rows: 3, maxLength: 4000 },
    { name: 'napredak', label: 'Napredak', rows: 3, maxLength: 4000 },
    { name: 'napomene', label: 'Napomene', rows: 3, maxLength: 4000 },
  ]
  return []
}

function dateInputValue(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function FormDialog({ type, record, references, onClose, onSave }) {
  const fields = fieldsFor(type, record, references)
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => {
    const current = record?.[field.name]
    if (field.type === 'date') return [field.name, dateInputValue(current)]
    if (type === 'guardian' && field.name === 'status' && !record) return [field.name, '1']
    if (field.name === 'vaspitac_id' && !current) return [field.name, 'null']
    if (field.type === 'select' && !current) return [field.name, '']
    return [field.name, current ?? '']
  })))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setFieldErrors({})
    const body = {}
    fields.forEach(({ name, type: fieldType }) => {
      const value = values[name]
      if (name === 'password' && !value) return
      if (value === '' && !record) return
      if (fieldType === 'number' && value !== '') body[name] = Number(value)
      else if (fieldType === 'select' && value === 'null') body[name] = null
      else body[name] = value === '' ? null : value
    })
    try {
      await onSave(body)
    } catch (saveError) {
      setError(saveError.message || 'Podatke nije moguće sačuvati.')
      setFieldErrors(Object.fromEntries(Object.entries(saveError.errors || {}).map(([key, messages]) => [key, Array.isArray(messages) ? messages[0] : String(messages)])))
    } finally {
      setBusy(false)
    }
  }

  const titles = { child: 'dijete', group: 'grupu', educator: 'vaspitača', guardian: 'roditelja', activity: 'zapis', enrollment: 'zahtjev za upis' }
  const title = type === 'enrollment' ? 'Zahtjev za upis djeteta' : `${record ? 'Uredi' : 'Dodaj'} ${titles[type]}`
  return <Modal title={title} subtitle={type === 'enrollment' ? 'Unesite podatke djeteta. Status zahtjeva možete pratiti u svom profilu.' : 'Unesite podatke u označena polja.'} onClose={onClose}>
    <form className="dialog-form" onSubmit={submit}>
      <div className="dialog-form-grid">{fields.map((field) => <Field key={field.name} {...field} value={values[field.name]} error={fieldErrors[field.name]} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} />)}</div>
      {error && <div className="form-alert" role="alert">{error}</div>}
      {type === 'group' && <p className="form-hint">Dodjela vaspitača upravlja se kroz grupu kako bi veza ostala usklađena sa evidencijom.</p>}
      <div className="dialog-actions"><button type="button" className="button button-ghost" onClick={onClose} disabled={busy}>Odustani</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Čuvanje...</> : record ? 'Sačuvaj promjene' : type === 'enrollment' ? 'Pošalji zahtjev' : 'Sačuvaj'}</button></div>
    </form>
  </Modal>
}

function ReviewDialog({ record, groups, onClose, onSave }) {
  const [status, setStatus] = useState('odobren')
  const [groupId, setGroupId] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    if (status === 'odobren' && !groupId) { setError('Odaberite grupu za odobrenje upisa.'); return }
    setError('')
    setBusy(true)
    try {
      await onSave(status === 'odobren' ? { status, grupa_id: groupId } : { status, razlog_odbijanja: reason || null })
    } catch (saveError) {
      setError(saveError.message || 'Zahtjev nije moguće obraditi.')
    } finally { setBusy(false) }
  }
  return <Modal title={`Pregled zahtjeva · ${personName(record)}`} subtitle="Odobrite upis uz dodjelu grupe ili odbijte uz opcionalno obrazloženje." onClose={onClose}>
    <form className="dialog-form" onSubmit={submit}>
      <div className="review-child-summary"><span className="request-avatar">{record.ime?.slice(0, 1)}</span><span><strong>{personName(record)}</strong><small>Rođen/a {formatDate(record.datum_rodjenja)} · {record.kontakt_roditelja || 'Kontakt nije naveden'}</small></span></div>
      <Field name="review-status" label="Odluka" options={[{ value: 'odobren', label: 'Odobriti upis' }, { value: 'odbijen', label: 'Odbiti zahtjev' }]} value={status} onChange={(event) => { setStatus(event.target.value); setError('') }} required />
      {status === 'odobren' ? <Field name="review-group" label="Dodijeli grupu" options={groups.map((group) => ({ value: getId(group, 'grupa'), label: group.naziv_grupe || 'Grupa' }))} value={groupId} onChange={(event) => setGroupId(event.target.value)} required /> : <Field name="review-reason" label="Razlog odbijanja (opcionalno)" rows={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} />}
      {error && <div className="form-alert" role="alert">{error}</div>}
      <div className="dialog-actions"><button type="button" className="button button-ghost" onClick={onClose} disabled={busy}>Odustani</button><button className={`button ${status === 'odobren' ? 'button-primary' : 'button-danger'}`} type="submit" disabled={busy}>{busy ? 'Obrada...' : status === 'odobren' ? 'Odobri upis' : 'Odbij zahtjev'}</button></div>
    </form>
  </Modal>
}

function DetailDialog({ type, record, references, onClose, onActivities }) {
  const labelMaps = {
    child: { ime: 'Ime', prezime: 'Prezime', datum_rodjenja: 'Datum rođenja', pol: 'Pol', adresa: 'Adresa', zdravstvene_napomene: 'Zdravstvene napomene', upis_status: 'Status upisa' },
    group: { naziv_grupe: 'Naziv grupe', uzrast: 'Uzrast', max_br_clanova: 'Kapacitet', status: 'Status', _memberCount: 'Broj djece', _educatorName: 'Vaspitač' },
    educator: { ime: 'Ime', prezime: 'Prezime', username: 'Korisničko ime', statuss: 'Radni status', grupa_id: 'Grupa' },
    guardian: { ime: 'Ime', prezime: 'Prezime', kontakt: 'Kontakt', adresa: 'Adresa', username: 'Korisničko ime', status: 'Status' },
    enrollment: { ime: 'Ime djeteta', prezime: 'Prezime', datum_rodjenja: 'Datum rođenja', pol: 'Pol', adresa: 'Adresa', zdravstvene_napomene: 'Zdravstvene napomene', kontakt_roditelja: 'Kontakt roditelja', status: 'Status', razlog_odbijanja: 'Razlog odbijanja' },
  }
  const names = labelMaps[type] || {}
  const fields = Object.entries(names).filter(([key]) => record[key] !== undefined && record[key] !== null && record[key] !== '')
  const resolveValue = (key, value) => {
    if (key === 'datum_rodjenja') return formatDate(value)
    if (key === 'grupa_id') return references.groups?.find((group) => getId(group, 'grupa') === value)?.naziv_grupe || 'Dodijeljena grupa'
    if (key === 'status' && type === 'enrollment') return <StatusBadge status={value} />
    if (key === 'upis_status') return <StatusBadge status={value} />
    return String(value)
  }
  return <Modal title={personName(record)} subtitle={{ child: 'Profil djeteta', group: 'Detalji grupe', educator: 'Profil vaspitača', guardian: 'Profil roditelja', enrollment: 'Detalji zahtjeva' }[type] || 'Detalji'} onClose={onClose}>
    <div className="detail-grid">{fields.map(([key, value]) => <div className="detail-field" key={key}><span>{names[key]}</span><strong>{resolveValue(key, value)}</strong></div>)}</div>
    {record.staratelj_id && type === 'child' && <div className="detail-field detail-full"><span>Roditelj / staratelj</span><strong>{references.guardians?.length ? personName(references.guardians.find((guardian) => getId(guardian, 'staratelj') === record.staratelj_id) || {}) : 'Roditelj evidentiran'}</strong></div>}
    {record.grupa_id && type === 'child' && <div className="detail-field detail-full"><span>Grupa</span><strong>{references.groups?.find((group) => getId(group, 'grupa') === record.grupa_id)?.naziv_grupe || 'Dodijeljena grupa'}</strong></div>}
    {onActivities && <button className="button button-soft detail-activity-button" onClick={onActivities}><Icon name="activity" size={16} />Otvori dnevnik aktivnosti</button>}
    <div className="dialog-actions"><button className="button button-primary" onClick={onClose}>Zatvori</button></div>
  </Modal>
}

function ConfirmDialog({ title, message, onClose, onConfirm }) {
  return <Modal title={title} subtitle={message} onClose={onClose}>
    <div className="confirm-warning"><span className="warning-icon"><Icon name="trash" size={20} /></span><span>Brisanje može uticati na povezane podatke. Provjerite odabrani zapis prije nastavka.</span></div>
    <div className="dialog-actions"><button className="button button-ghost" onClick={onClose}>Odustani</button><button className="button button-danger" onClick={onConfirm}>Da, obriši</button></div>
  </Modal>
}

function Modal({ title, subtitle, children, onClose }) {
  useEffect(() => {
    const handleKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal-card" role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><div><span className="eyebrow">MALI SVIJET · EVIDENCIJA</span><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button modal-close" aria-label="Zatvori" onClick={onClose}><Icon name="close" size={19} /></button></div><div className="modal-content">{children}</div></section></div>
}

export default App

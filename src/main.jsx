import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  HeartPulse,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound
} from 'lucide-react';
import './styles.css';

const starterPrompts = [
  'I have stomach pain',
  'How can I prevent dengue?',
  'What are signs of dehydration?',
  'I cannot breathe properly',
  'Give me fever care tips',
  'How can I improve sleep?'
];

const quickTopics = [
  {
    icon: HeartPulse,
    label: 'Symptom check',
    prompt: 'I have fever and body pain. What general care steps should I follow?',
    text: 'Common symptoms and when to seek care'
  },
  {
    icon: ShieldCheck,
    label: 'Disease prevention',
    prompt: 'Give me simple public health tips to prevent dengue and seasonal flu',
    text: 'Mosquito control, hygiene, vaccines, and protection'
  },
  {
    icon: Activity,
    label: 'Daily wellness',
    prompt: 'Give me simple daily wellness tips for sleep, hydration, and stress',
    text: 'Sleep, hydration, movement, and stress basics'
  },
  {
    icon: FileText,
    label: 'Emergency signs',
    prompt: 'What warning signs mean someone should seek urgent medical help?',
    text: 'Red flags that need urgent attention'
  }
];

const safetyCards = [
  'General information only',
  'No diagnosis or prescriptions',
  'Emergency redirection built in'
];

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatTime(value = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return formatTime();

  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

function createInitialMessages() {
  return [
    {
      id: 1,
      role: 'assistant',
      content:
        'Hi, I can help with general public health questions like prevention, common symptoms, wellness, and when to seek care. I cannot diagnose or replace a clinician.',
      time: formatTime()
    }
  ];
}

function IconButton({ label, children, className = 'icon-button', ...props }) {
  return (
    <button
      className={className}
      type="button"
      aria-label={label}
      title={label}
      data-tooltip={label}
      {...props}
    >
      {children}
    </button>
  );
}

function cleanMessageLine(line) {
  return line.replace(/\*\*/g, '').trim();
}

function MessageContent({ content }) {
  const blocks = [];
  let orderedItems = [];
  let unorderedItems = [];
  const normalizedContent = content.replace(/\s+(\d+[.)]\s+)/g, '\n$1');

  function flushLists() {
    if (orderedItems.length) {
      blocks.push({ type: 'ol', items: orderedItems });
      orderedItems = [];
    }
    if (unorderedItems.length) {
      blocks.push({ type: 'ul', items: unorderedItems });
      unorderedItems = [];
    }
  }

  normalizedContent.split(/\r?\n/).forEach((rawLine) => {
    const line = cleanMessageLine(rawLine);
    if (!line) {
      flushLists();
      return;
    }

    const numbered = line.match(/^\d+[.)]\s+(.+)/);
    if (numbered) {
      if (unorderedItems.length) {
        blocks.push({ type: 'ul', items: unorderedItems });
        unorderedItems = [];
      }
      orderedItems.push(numbered[1]);
      return;
    }

    const bulleted = line.match(/^[-*]\s+(.+)/);
    if (bulleted) {
      if (orderedItems.length) {
        blocks.push({ type: 'ol', items: orderedItems });
        orderedItems = [];
      }
      unorderedItems.push(bulleted[1]);
      return;
    }

    flushLists();
    blocks.push({ type: 'p', text: line });
  });

  flushLists();

  return (
    <div className="message-content">
      {blocks.map((block, index) => {
        if (block.type === 'ol') {
          return (
            <ol key={`ol-${index}`}>
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={`ul-${index}`}>
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          );
        }

        return <p key={`p-${index}`}>{block.text}</p>;
      })}
    </div>
  );
}

function App() {
  const [authToken, setAuthToken] = useState(() => window.localStorage.getItem('healthguide-token') || '');
  const [userEmail, setUserEmail] = useState(() => window.localStorage.getItem('healthguide-user') || '');
  const [authMode, setAuthMode] = useState('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [messages, setMessages] = useState(() => createInitialMessages());
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSafetyOpen, setIsSafetyOpen] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [toast, setToast] = useState(null);
  const messageId = useRef(2);
  const toastTimeout = useRef(null);
  const isAuthenticated = Boolean(authToken);

  const activeTopic = useMemo(() => {
    const userMessages = messages.filter((message) => message.role === 'user');
    return userMessages.length ? 'Conversation active' : 'Ready for a health question';
  }, [messages]);

  const visibleSessions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return sessions;
    return sessions.filter((session) => (session.title || 'Untitled chat').toLowerCase().includes(query));
  }, [sessions, searchQuery]);

  useEffect(() => {
    if (isAuthenticated) {
      loadSessions();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    return () => {
      if (toastTimeout.current) {
        window.clearTimeout(toastTimeout.current);
      }
    };
  }, []);

  function showToast(message) {
    setToast(message);
    if (toastTimeout.current) {
      window.clearTimeout(toastTimeout.current);
    }
    toastTimeout.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }

  function authHeaders(extraHeaders = {}) {
    return {
      ...extraHeaders,
      Authorization: `Bearer ${authToken}`
    };
  }

  function validateAuthForm(email, password) {
    if (!email) {
      return 'Please enter your email address.';
    }

    if (!EMAIL_PATTERN.test(email)) {
      return 'Please enter a valid email address.';
    }

    if (!password) {
      return 'Please enter your password.';
    }

    if (password.length < 6) {
      return 'Password must be at least 6 characters.';
    }

    return '';
  }

  function getAuthErrorMessage(error) {
    const cleanError = (message) =>
      message.replace(/^Value error,\s*/i, '').replace(/^Input should be\s*/i, 'Please enter ');

    if (typeof error?.message === 'string' && error.message === 'Failed to fetch') {
      return 'Backend is not reachable. Please start the backend server and try again.';
    }

    if (Array.isArray(error?.detail)) {
      return cleanError(error.detail[0]?.msg || 'Please check the form and try again.');
    }

    if (typeof error?.detail === 'string') {
      return cleanError(error.detail);
    }

    if (typeof error?.message === 'string') {
      return cleanError(error.message);
    }

    return 'Authentication failed. Please try again.';
  }

  async function loadSessions() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions`, {
        headers: authHeaders()
      });
      if (!response.ok) return;
      const data = await response.json();
      setSessions(data);
    } catch {
      setSessions([]);
    }
  }

  async function loadSession(id) {
    if (isThinking || isLoadingSession) return;

    setIsLoadingSession(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions/${id}`, {
        headers: authHeaders()
      });
      if (!response.ok) {
        throw new Error('Session request failed');
      }

      const data = await response.json();
      const loadedMessages = data.messages.map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        isEmergency: false,
        time: formatTime(message.created_at)
      }));

      setSessionId(data.id);
      setMessages(loadedMessages.length ? loadedMessages : createInitialMessages());
      messageId.current =
        loadedMessages.reduce((maxId, message) => Math.max(maxId, message.id), 1) + 1;
    } catch {
      setMessages([
        ...createInitialMessages(),
        {
          id: messageId.current++,
          role: 'assistant',
          content: 'Unable to load the saved conversation. Please check that the backend server is running.',
          sources: ['History error'],
          time: formatTime()
        }
      ]);
    } finally {
      setIsLoadingSession(false);
    }
  }

  function startNewChat() {
    setSessionId(null);
    setMessages(createInitialMessages());
    setInput('');
    messageId.current = 2;
  }

  async function deleteSession(event, id) {
    event.stopPropagation();

    const conversation = sessions.find((session) => session.id === id);
    const title = conversation?.title || 'this conversation';
    const shouldDelete = window.confirm(`Delete "${title}"? This cannot be undone.`);
    if (!shouldDelete) return;

    setDeletingSessionId(id);
    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });

      if (!response.ok) {
        throw new Error('Delete request failed');
      }

      setSessions((current) => current.filter((session) => session.id !== id));
      if (sessionId === id) {
        startNewChat();
      }
      showToast('Conversation deleted.');
    } catch {
      window.alert('Unable to delete this conversation. Please try again.');
    } finally {
      setDeletingSessionId(null);
    }
  }

  async function renameSession(event, session) {
    event.stopPropagation();

    const nextTitle = window.prompt('Rename conversation', session.title || 'Untitled chat');
    const trimmedTitle = nextTitle?.trim();
    if (!trimmedTitle) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions/${session.id}`, {
        method: 'PATCH',
        headers: authHeaders({
          'Content-Type': 'application/json'
        }),
        body: JSON.stringify({ title: trimmedTitle })
      });

      if (!response.ok) {
        throw new Error('Rename request failed');
      }

      const updatedSession = await response.json();
      setSessions((current) =>
        current.map((item) => (item.id === updatedSession.id ? updatedSession : item))
      );
      showToast('Conversation renamed.');
    } catch {
      window.alert('Unable to rename this conversation. Please try again.');
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    const email = loginForm.email.trim();
    const password = loginForm.password;
    const validationError = validateAuthForm(email, password);

    if (validationError) {
      setLoginError(validationError);
      return;
    }

    const endpoint =
      authMode === 'register'
        ? '/api/auth/register'
        : '/api/auth/login';

    try {
      setIsAuthenticating(true);
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Authentication failed' }));
        throw error;
      }

      const data = await response.json();
      window.localStorage.setItem('healthguide-token', data.access_token);
      window.localStorage.setItem('healthguide-user', data.email);
      setAuthToken(data.access_token);
      setUserEmail(data.email);
      setLoginError('');
    } catch (error) {
      setLoginError(getAuthErrorMessage(error));
    } finally {
      setIsAuthenticating(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem('healthguide-token');
    window.localStorage.removeItem('healthguide-user');
    setAuthToken('');
    setUserEmail('');
    setLoginForm({ email: '', password: '' });
    setSessions([]);
    startNewChat();
  }

  function downloadChat() {
    const conversation = messages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .map((message) => {
        const sender = message.role === 'assistant' ? 'HealthGuide AI' : 'You';
        return `${sender} (${message.time})\n${message.content}`;
      })
      .join('\n\n');

    const text = `HealthGuide AI Chat Export\nUser: ${userEmail || 'Guest'}\nGenerated: ${new Date().toLocaleString()}\n\n${conversation}`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `healthguide-chat-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Chat downloaded.');
  }

  function toggleSearch() {
    setIsSearchOpen((current) => !current);
    if (isSafetyOpen) {
      setIsSafetyOpen(false);
    }
  }

  function toggleSafetyNotes() {
    setIsSafetyOpen((current) => !current);
    setIsSearchOpen(false);
  }

  async function sendMessage(value = input) {
    const trimmed = value.trim();
    if (!trimmed || isThinking) return;

    const userMessage = {
      id: messageId.current++,
      role: 'user',
      content: trimmed,
      time: formatTime()
    };

    setMessages((current) => [...current, userMessage]);
    setInput('');
    setIsThinking(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: authHeaders({
          'Content-Type': 'application/json'
        }),
        body: JSON.stringify({
          message: trimmed,
          session_id: sessionId
        })
      });

      if (!response.ok) {
        throw new Error('Chat request failed');
      }

      const data = await response.json();
      setSessionId(data.session_id);
      loadSessions();

      setMessages((current) => [
        ...current,
        {
          id: messageId.current++,
          role: 'assistant',
          content: data.reply,
          isEmergency: data.is_emergency,
          sources: [
            data.safety_notice,
            ...(data.sources ?? []).map((source) => source.title)
          ],
          time: formatTime()
        }
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: messageId.current++,
          role: 'assistant',
          isEmergency: false,
          content:
            'Unable to connect to the backend. Please check that the backend server is running, then try again.',
          sources: ['Connection error'],
          time: formatTime()
        }
      ]);
    } finally {
      setIsThinking(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage();
  }

  const dashboardName = userEmail ? userEmail.split('@')[0] : 'User';

  if (!isAuthenticated) {
    return (
      <main className="login-shell">
        <section className="login-panel" aria-label="Login">
          <div className="login-brand">
            <div className="brand-mark">
              <HeartPulse size={22} aria-hidden="true" />
            </div>
            <div>
              <p className="eyebrow">
                Public health assistant
              </p>
              <h1>HealthGuide AI</h1>
            </div>
          </div>

          <div className="auth-tabs" aria-label="Authentication mode">
            <button
              className={authMode === 'login' ? 'active' : ''}
              type="button"
              onClick={() => {
                setAuthMode('login');
                setLoginError('');
              }}
            >
              Login
            </button>
            <button
              className={authMode === 'register' ? 'active' : ''}
              type="button"
              onClick={() => {
                setAuthMode('register');
                setLoginError('');
              }}
            >
              Register
            </button>
          </div>

          <form className="login-form" onSubmit={handleLogin}>
            <label htmlFor="email">Email</label>
            <div className="input-row">
              <Mail size={18} aria-hidden="true" />
              <input
                id="email"
                type="email"
                value={loginForm.email}
                onChange={(event) =>
                  setLoginForm((current) => ({ ...current, email: event.target.value }))
                }
                autoComplete="email"
                placeholder="name@example.com"
                required
              />
            </div>

            <label htmlFor="password">Password</label>
            <div className="input-row">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                id="password"
                type="password"
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((current) => ({ ...current, password: event.target.value }))
                }
                autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                placeholder="Minimum 6 characters"
                minLength="6"
                required
              />
            </div>

            {authMode === 'login' ? (
              <button
                className="forgot-password-button"
                type="button"
                onClick={() => window.alert('Password reset is not enabled for this demo. Please register with a new account or contact the project admin.')}
              >
                Forgot password?
              </button>
            ) : null}

            {loginError ? <p className="login-error">{loginError}</p> : null}

            <button className="login-button" type="submit" disabled={isAuthenticating}>
              {isAuthenticating
                ? 'Please wait...'
                : authMode === 'register'
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      {toast ? (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={18} aria-hidden="true" />
          {toast}
        </div>
      ) : null}

      <aside className="side-panel" aria-label="Health chatbot context">
        <div className="brand-row">
          <div className="brand-mark">
            <HeartPulse size={22} aria-hidden="true" />
          </div>
          <div>
            <p className="eyebrow">Public health assistant</p>
            <h1>HealthGuide AI</h1>
          </div>
        </div>

        <section className="status-panel" aria-label="Safety status">
          <div className="status-header">
            <Sparkles size={18} aria-hidden="true" />
            <span>User Dashboard</span>
          </div>
          <h2>Welcome, {dashboardName}</h2>
          <p>
            Manage your chats and ask the AI public health chatbot for general guidance.
          </p>
          <div className="dashboard-actions">
            <button
              className={!sessionId ? 'active' : ''}
              type="button"
              onClick={startNewChat}
              aria-pressed={!sessionId}
            >
              <Plus size={16} aria-hidden="true" />
              New Chat
            </button>
            <button
              className={isSearchOpen ? 'active' : ''}
              type="button"
              onClick={toggleSearch}
              aria-pressed={isSearchOpen}
            >
              <Search size={16} aria-hidden="true" />
              Search Chats
            </button>
          </div>
        </section>

        <section className="topic-list" aria-label="Health topics">
          {quickTopics.map((topic) => {
            const Icon = topic.icon;
            return (
              <button
                className="topic-button"
                key={topic.label}
                type="button"
                onClick={() => sendMessage(topic.prompt)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>
                  <strong>{topic.label}</strong>
                  <small>{topic.text}</small>
                </span>
              </button>
            );
          })}
        </section>

        <section className="history-panel" aria-label="Saved conversations">
          <div className="history-header">
            <span>Recent Chat History</span>
            <IconButton className="small-icon-button" onClick={startNewChat} label="Start new chat">
              <Plus size={16} />
            </IconButton>
          </div>
          <p className="history-count">
            {visibleSessions.length} of {sessions.length} saved chats
          </p>
          {isSearchOpen ? (
            <div className="history-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search saved chats..."
                autoFocus
              />
              {searchQuery ? (
                <button type="button" onClick={() => setSearchQuery('')}>
                  Clear
                </button>
              ) : null}
            </div>
          ) : null}
          <div className="history-list">
            {visibleSessions.length ? (
              visibleSessions.map((session) => (
                <button
                  className={`history-button ${session.id === sessionId ? 'active' : ''}`}
                  key={session.id}
                  type="button"
                  onClick={() => loadSession(session.id)}
                >
                  <span className="history-title">
                    <span>{session.title || 'Untitled chat'}</span>
                    <span className="history-actions">
                      <IconButton
                        className="edit-history-button"
                        onClick={(event) => renameSession(event, session)}
                        label="Rename conversation"
                      >
                        <Pencil size={14} />
                      </IconButton>
                      <IconButton
                        className="delete-history-button"
                        onClick={(event) => deleteSession(event, session.id)}
                        disabled={deletingSessionId === session.id}
                        label="Delete conversation"
                      >
                        <Trash2 size={14} />
                      </IconButton>
                    </span>
                  </span>
                  <small>{formatTime(session.created_at)}</small>
                </button>
              ))
            ) : (
              <p className="empty-history">
                {searchQuery.trim() ? 'No saved chats match your search' : 'No saved chats yet'}
              </p>
            )}
          </div>
        </section>

        <section className="safety-list" aria-label="Safety guardrails">
          {safetyCards.map((item) => (
            <div className="safety-item" key={item}>
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{item}</span>
            </div>
          ))}
        </section>
      </aside>

      <section className="chat-panel" aria-label="Chat conversation">
        <header className="chat-header">
          <IconButton
            className={`icon-button mobile-only ${!sessionId ? 'active' : ''}`}
            onClick={startNewChat}
            label="Start new chat"
          >
            <Plus size={20} />
          </IconButton>
          <div>
            <p className="eyebrow">User Dashboard - {activeTopic}</p>
            <h2>AI Public Health Chatbot</h2>
          </div>
          <div className="header-actions">
            <div className="user-chip" title={userEmail}>
              <UserRound size={16} aria-hidden="true" />
              <span>{userEmail || 'Guest'}</span>
            </div>
            <IconButton onClick={downloadChat} label="Download chat">
              <Download size={19} />
            </IconButton>
            <IconButton
              className={`icon-button ${isSearchOpen ? 'active' : ''}`}
              onClick={toggleSearch}
              label="Search chats"
            >
              <Search size={19} />
            </IconButton>
            <IconButton
              className={`icon-button ${isSafetyOpen ? 'active' : ''}`}
              onClick={toggleSafetyNotes}
              label="View safety notes"
            >
              <AlertTriangle size={19} />
            </IconButton>
            <IconButton onClick={handleLogout} label="Log out">
              <LogOut size={19} />
            </IconButton>
          </div>
        </header>

        {isSafetyOpen ? (
          <section className="utility-panel safety-notes-panel" aria-label="Safety notes">
            <div>
              <strong>Safety notes</strong>
              <p>This chatbot provides general public health information only.</p>
            </div>
            <ul>
              <li>No diagnosis, prescriptions, or treatment decisions.</li>
              <li>For personal symptoms, contact a qualified healthcare professional.</li>
              <li>For breathing trouble, chest pain, severe bleeding, or unconsciousness, seek emergency help.</li>
            </ul>
          </section>
        ) : null}

        <div className="messages" aria-live="polite">
          {messages.map((message) => (
            <article
              className={`message ${message.role} ${message.isEmergency ? 'emergency' : ''}`}
              key={message.id}
            >
              <div className="avatar" aria-hidden="true">
                {message.role === 'assistant' ? <Bot size={18} /> : <UserRound size={18} />}
              </div>
              <div className="bubble">
                <div className="message-meta">
                  <span>
                    {message.isEmergency ? <AlertTriangle size={14} aria-hidden="true" /> : null}
                    {message.role === 'assistant' ? 'HealthGuide AI' : 'You'}
                  </span>
                  <span>
                    <Clock3 size={13} aria-hidden="true" />
                    {message.time}
                  </span>
                </div>
                <MessageContent content={message.content} />
                {message.sources?.length ? (
                  <div className="sources" aria-label="Sources">
                    {message.sources.map((source) => (
                      <span key={source}>{source}</span>
                    ))}
                  </div>
                ) : null}
              </div>
            </article>
          ))}

          {isThinking ? (
            <article className="message assistant">
              <div className="avatar" aria-hidden="true">
                <Bot size={18} />
              </div>
              <div className="bubble thinking">
                <Loader2 size={18} aria-hidden="true" />
                Checking the public health knowledge base
              </div>
            </article>
          ) : null}
        </div>

        <div className="starter-row" aria-label="Suggested questions">
          {starterPrompts.map((prompt) => (
            <button key={prompt} type="button" onClick={() => sendMessage(prompt)}>
              <MessageCircle size={15} aria-hidden="true" />
              {prompt}
            </button>
          ))}
        </div>

        <form className="composer" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="chat-input">
            Ask a health question
          </label>
          <textarea
            id="chat-input"
            rows="1"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask about prevention, symptoms, wellness, or when to seek care..."
          />
          <button className="send-button" type="submit" disabled={!input.trim() || isThinking}>
            <Send size={18} aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);

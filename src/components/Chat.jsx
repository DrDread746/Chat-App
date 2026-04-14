import { useState, useEffect, useRef } from 'react'

function Chat({ user, onLogout }) {
  const [messages, setMessages] = useState([])
  const [inputMessage, setInputMessage] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [onlineUsers, setOnlineUsers] = useState([])
  const [wsConnected, setWsConnected] = useState(false)
  const messagesEndRef = useRef(null)
  const wsRef = useRef(null)

  // Mock users for UI testing (will be replaced with real users from backend in Layer 2)
  const mockUsers = [
    { id: 2, username: 'alice', status: 'online' },
    { id: 3, username: 'bob', status: 'online' },
    { id: 4, username: 'charlie', status: 'offline' },
    { id: 5, username: 'diana', status: 'online' },
  ]

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Initialize WebSocket connection (placeholder for Layer 3)
  useEffect(() => {
    // For Layer 1: Just set mock online users
    // In Layer 3, this will be replaced with actual WebSocket connection
    setOnlineUsers(mockUsers)
    
    // Simulated WebSocket connection status for UI testing
    setWsConnected(true)
    
    // Cleanup function (placeholder for Layer 3)
    return () => {
      // wsRef.current?.close()
    }
  }, [])

  // Handle sending message
  const handleSendMessage = async (e) => {
    e.preventDefault()
    
    if (!inputMessage.trim()) return
    if (!selectedUser) {
      alert('Please select a user to chat with')
      return
    }

    const newMessage = {
      id: Date.now(),
      content: inputMessage,
      sender: user.username,
      receiver: selectedUser.username,
      timestamp: new Date().toISOString(),
      type: 'sent'
    }

    // Add message to local state (for UI testing)
    setMessages(prev => [...prev, newMessage])
    setInputMessage('')

    // In Layer 3, this will send via WebSocket
    // wsRef.current?.send(JSON.stringify(newMessage))

    // Simulate received message echo (for testing purposes)
    setTimeout(() => {
      const echoMessage = {
        id: Date.now() + 1,
        content: `Echo: ${inputMessage}`,
        sender: selectedUser.username,
        receiver: user.username,
        timestamp: new Date().toISOString(),
        type: 'received'
      }
      setMessages(prev => [...prev, echoMessage])
    }, 1000)
  }

  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const getInitials = (username) => {
    return username.charAt(0).toUpperCase()
  }

  return (
    <div className="chat-container">
      {/* Sidebar with user list */}
      <div className="sidebar">
        <div className="sidebar-header">
          <h3>Secure Chat</h3>
        </div>
        
        <div className="user-info">
          <div className="user-avatar">{getInitials(user.username)}</div>
          <span className="user-name">{user.username}</span>
        </div>
        
        <div className="users-list">
          <h4>Online Users</h4>
          {onlineUsers.map(u => (
            <div 
              key={u.id}
              className={`user-item ${selectedUser?.id === u.id ? 'active' : ''}`}
              onClick={() => setSelectedUser(u)}
            >
              <div className="user-avatar">{getInitials(u.username)}</div>
              <span>{u.username}</span>
              <span className={`user-status ${u.status}`}></span>
            </div>
          ))}
        </div>
        
        <div style={{ padding: '1rem', borderTop: '1px solid #e0e0e0' }}>
          <button className="logout-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>

      {/* Chat area */}
      <div className="chat-area">
        <div className="chat-header">
          <h3>
            {selectedUser ? (
              <>
                Chat with {selectedUser.username}
                <span className={`connection-status ${wsConnected ? 'connected' : 'disconnected'}`}>
                  {wsConnected ? 'Connected' : 'Disconnected'}
                </span>
              </>
            ) : (
              'Select a user to start chatting'
            )}
          </h3>
        </div>

        <div className="messages-container">
          {!selectedUser ? (
            <div className="empty-state">
              <div className="empty-state-icon">💬</div>
              <p>Select a user from the sidebar to start a conversation</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👋</div>
              <p>No messages yet. Say hello to {selectedUser.username}!</p>
            </div>
          ) : (
            messages
              .filter(m => 
                (m.sender === user.username && m.receiver === selectedUser.username) ||
                (m.sender === selectedUser.username && m.receiver === user.username)
              )
              .map(message => (
                <div 
                  key={message.id} 
                  className={`message ${message.type}`}
                >
                  <div className="message-header">
                    <span>{message.sender}</span>
                    <span>{formatTime(message.timestamp)}</span>
                  </div>
                  <div className="message-content">{message.content}</div>
                </div>
              ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <form className="message-input-container" onSubmit={handleSendMessage}>
          <input
            type="text"
            className="message-input"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder={selectedUser ? `Message ${selectedUser.username}...` : 'Select a user first...'}
            disabled={!selectedUser}
          />
          <button 
            type="submit" 
            className="send-btn"
            disabled={!inputMessage.trim() || !selectedUser}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22,2 15,22 11,13 2,9 22,2"></polygon>
            </svg>
          </button>
        </form>
      </div>
    </div>
  )
}

export default Chat

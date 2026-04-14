import { useState, useEffect, useRef, useCallback } from 'react'

function Chat({ user, onLogout }) {
  const [messages, setMessages] = useState([])
  const [inputMessage, setInputMessage] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [onlineUsers, setOnlineUsers] = useState([])
  const [wsConnected, setWsConnected] = useState(false)
  const messagesEndRef = useRef(null)
  const wsRef = useRef(null)

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Fetch online users
  const fetchOnlineUsers = useCallback(async () => {
    try {
      const response = await fetch('/api/users/online', {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      })
      if (response.ok) {
        const users = await response.json()
        // Filter out current user
        setOnlineUsers(users.filter(u => u.username !== user.username))
      }
    } catch (error) {
      console.error('Failed to fetch online users:', error)
    }
  }, [user])

  // Fetch chat history when selecting a user
  const fetchChatHistory = useCallback(async (otherUser) => {
    try {
      const response = await fetch(`/api/messages/history/${otherUser}`, {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      })
      if (response.ok) {
        const history = await response.json()
        // Convert to local message format
        const formattedMessages = history.map(msg => ({
          id: Date.now() + Math.random(),
          content: msg.content,
          sender: msg.sender,
          receiver: msg.receiver,
          timestamp: msg.timestamp,
          type: msg.sender === user.username ? 'sent' : 'received'
        }))
        setMessages(formattedMessages)
      }
    } catch (error) {
      console.error('Failed to fetch chat history:', error)
    }
  }, [user])

  // Handle user selection
  useEffect(() => {
    if (selectedUser) {
      fetchChatHistory(selectedUser.username)
    }
  }, [selectedUser, fetchChatHistory])

  // Initialize WebSocket connection
  useEffect(() => {
    fetchOnlineUsers()
    
    // Poll for online users every 5 seconds
    const pollInterval = setInterval(fetchOnlineUsers, 5000)

    // Establish WebSocket connection
    const wsUrl = `ws://localhost:8080/ws/chat?token=${user.token}`
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      console.log('WebSocket connected')
      setWsConnected(true)
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        
        if (data.type === 'JOIN') {
          // Update online users list
          const users = data.content.split(',').filter(u => u && u !== user.username)
          setOnlineUsers(users.map((username, idx) => ({ 
            id: idx, 
            username, 
            status: 'online' 
          })))
        } else if (data.type === 'CHAT') {
          // Add received message
          const newMessage = {
            id: Date.now() + Math.random(),
            content: data.content,
            sender: data.sender,
            receiver: data.receiver,
            timestamp: data.timestamp || new Date().toISOString(),
            type: data.sender === user.username ? 'sent' : 'received'
          }
          
          setMessages(prev => {
            // Avoid duplicates
            const exists = prev.some(m => 
              m.content === newMessage.content && 
              m.sender === newMessage.sender &&
              Math.abs(new Date(m.timestamp) - new Date(newMessage.timestamp)) < 1000
            )
            if (exists) return prev
            return [...prev, newMessage]
          })
        }
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error)
      }
    }

    ws.onclose = () => {
      console.log('WebSocket disconnected')
      setWsConnected(false)
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
      setWsConnected(false)
    }

    return () => {
      clearInterval(pollInterval)
      ws.close()
    }
  }, [user, fetchOnlineUsers])

  // Handle sending message
  const handleSendMessage = async (e) => {
    e.preventDefault()
    
    if (!inputMessage.trim()) return
    if (!selectedUser) {
      alert('Please select a user to chat with')
      return
    }

    const messageData = {
      type: 'CHAT',
      sender: user.username,
      receiver: selectedUser.username,
      content: inputMessage,
      timestamp: new Date().toISOString()
    }

    // Send via WebSocket
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(messageData))
      
      // Add to local state immediately for better UX
      const newMessage = {
        id: Date.now(),
        content: inputMessage,
        sender: user.username,
        receiver: selectedUser.username,
        timestamp: new Date().toISOString(),
        type: 'sent'
      }
      setMessages(prev => [...prev, newMessage])
      setInputMessage('')
    } else {
      alert('Connection lost. Please refresh the page.')
    }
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
          <h4>Online Users ({onlineUsers.length})</h4>
          {onlineUsers.length === 0 ? (
            <p style={{ padding: '1rem', color: '#999', textAlign: 'center' }}>
              No users online
            </p>
          ) : (
            onlineUsers.map(u => (
              <div 
                key={u.username}
                className={`user-item ${selectedUser?.username === u.username ? 'active' : ''}`}
                onClick={() => setSelectedUser(u)}
              >
                <div className="user-avatar">{getInitials(u.username)}</div>
                <span>{u.username}</span>
                <span className={`user-status ${u.status}`}></span>
              </div>
            ))
          )}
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
            messages.map(message => (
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

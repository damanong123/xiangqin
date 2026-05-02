let currentUser = null;
let currentChatUserId = null;

document.addEventListener('DOMContentLoaded', () => {
  checkLoginStatus();
  initEventListeners();
});

function checkLoginStatus() {
  fetch('/api/user')
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        currentUser = data.user;
        showMainPage();
      } else {
        showLoginPage();
      }
    })
    .catch(() => {
      showLoginPage();
    });
}

function showLoginPage() {
  document.getElementById('login-page').classList.add('active');
  document.getElementById('main-page').classList.remove('active');
  document.body.className = '';
}

function showMainPage() {
  document.getElementById('login-page').classList.remove('active');
  document.getElementById('main-page').classList.add('active');
  
  applyTheme();
  updateWelcomeText();
  loadDiscoverPage();
  loadNotifications();
  loadProfile();
}

function applyTheme() {
  if (currentUser && currentUser.gender === 'male') {
    document.body.className = 'theme-male';
    document.getElementById('app-title').textContent = '💙 相亲交友平台';
  } else if (currentUser && currentUser.gender === 'female') {
    document.body.className = 'theme-female';
    document.getElementById('app-title').textContent = '💗 相亲交友平台';
  }
}

function updateWelcomeText() {
  if (currentUser) {
    document.getElementById('welcome-user').textContent = `欢迎，${currentUser.username}`;
  }
}

function initEventListeners() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const tab = btn.dataset.tab;
      document.querySelectorAll('.form').forEach(f => f.classList.remove('active'));
      document.getElementById(`${tab}-form`).classList.add('active');
      clearFormMessages();
    });
  });

  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('register-form').addEventListener('submit', handleRegister);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const section = btn.dataset.nav;
      document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
      document.getElementById(`${section}-section`).classList.add('active');
      
      if (section === 'discover') loadDiscoverPage();
      if (section === 'videos') loadVideosPage();
      if (section === 'messages') loadConversations();
      if (section === 'profile') loadProfile();
    });
  });

  document.getElementById('notification-btn').addEventListener('click', showNotificationModal);
  document.getElementById('close-notification-modal').addEventListener('click', hideNotificationModal);
  document.getElementById('notification-modal').addEventListener('click', (e) => {
    if (e.target.id === 'notification-modal') hideNotificationModal();
  });

  document.getElementById('video-upload-form').addEventListener('submit', handleVideoUpload);
  document.getElementById('edit-profile-btn').addEventListener('click', showProfileEdit);
  document.getElementById('cancel-edit-btn').addEventListener('click', hideProfileEdit);
  document.getElementById('profile-edit-form').addEventListener('submit', handleProfileUpdate);

  document.getElementById('back-to-conversations').addEventListener('click', showConversationsView);
  document.getElementById('chat-form').addEventListener('submit', handleSendMessage);
}

function clearFormMessages() {
  document.getElementById('login-error').textContent = '';
  document.getElementById('reg-error').textContent = '';
  document.getElementById('reg-success').textContent = '';
}

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const gender = document.getElementById('login-gender').value;

  if (!username || !password || !gender) {
    document.getElementById('login-error').textContent = '请填写用户名、密码并选择性别';
    return;
  }

  fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, gender })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        currentUser = data.user;
        showMainPage();
      } else {
        document.getElementById('login-error').textContent = data.message;
      }
    })
    .catch(() => {
      document.getElementById('login-error').textContent = '登录失败，请稍后重试';
    });
}

function handleRegister(e) {
  e.preventDefault();
  const password = document.getElementById('reg-password').value;
  const password2 = document.getElementById('reg-password2').value;

  if (password !== password2) {
    document.getElementById('reg-error').textContent = '两次输入的密码不一致';
    return;
  }

  const userData = {
    username: document.getElementById('reg-username').value.trim(),
    password: password,
    gender: document.getElementById('reg-gender').value,
    age: document.getElementById('reg-age').value,
    occupation: document.getElementById('reg-occupation').value.trim(),
    hobbies: document.getElementById('reg-hobbies').value.trim(),
    bio: document.getElementById('reg-bio').value.trim()
  };

  if (!userData.username || !userData.password || !userData.gender) {
    document.getElementById('reg-error').textContent = '请填写必填信息';
    return;
  }

  fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData)
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        document.getElementById('reg-error').textContent = '';
        document.getElementById('reg-success').textContent = '注册成功！请登录';
        setTimeout(() => {
          document.querySelectorAll('.tab-btn')[0].click();
        }, 1500);
      } else {
        document.getElementById('reg-error').textContent = data.message;
      }
    })
    .catch(() => {
      document.getElementById('reg-error').textContent = '注册失败，请稍后重试';
    });
}

function handleLogout() {
  fetch('/api/logout', { method: 'POST' })
    .then(() => {
      currentUser = null;
      showLoginPage();
    });
}

function loadDiscoverPage() {
  fetch('/api/discover')
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        renderDiscoverUsers(data.users);
      }
    })
    .catch(console.error);
}

function renderDiscoverUsers(users) {
  const list = document.getElementById('discover-list');
  const empty = document.getElementById('discover-empty');

  if (!users || users.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  
  list.innerHTML = users.map(user => `
    <div class="user-card" data-user-id="${user.id}">
      <div class="user-card-header">
        <div class="user-avatar">
          ${user.avatar ? `<img src="${user.avatar}" alt="${user.username}">` : (user.gender === 'female' ? '👩' : '👨')}
        </div>
        <div>
          <div class="user-name">${escapeHtml(user.username)}</div>
          <div style="color: var(--text-light); font-size: 14px;">
            ${user.age ? user.age + '岁' : ''} ${user.occupation ? '· ' + escapeHtml(user.occupation) : ''}
          </div>
        </div>
      </div>
      <div class="user-info">
        ${user.hobbies ? `<div class="user-info-item"><strong>兴趣：</strong><span>${escapeHtml(user.hobbies)}</span></div>` : ''}
        ${user.bio ? `<div class="user-info-item"><strong>简介：</strong><span>${escapeHtml(user.bio)}</span></div>` : ''}
      </div>
      <div class="user-actions">
        <button class="btn ${user.isFollowed ? 'unfollow-btn' : 'follow-btn'}" 
                onclick="toggleFollow('${user.id}', ${user.isFollowed}, this)">
          ${user.isFollowed ? '取消关注' : '关注'}
        </button>
        <button class="btn chat-btn" onclick="startChat('${user.id}', '${escapeHtml(user.username)}')">
          聊天
        </button>
      </div>
    </div>
  `).join('');
}

function toggleFollow(userId, isFollowed, btn) {
  const method = isFollowed ? 'DELETE' : 'POST';
  
  fetch(`/api/follow/${userId}`, { method })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        loadDiscoverPage();
        loadNotifications();
      }
    })
    .catch(console.error);
}

function startChat(userId, username) {
  currentChatUserId = userId;
  document.getElementById('chat-username').textContent = username;
  
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelector('.nav-btn[data-nav="messages"]').classList.add('active');
  document.getElementById('messages-section').classList.add('active');
  
  showChatView();
  loadMessages(userId);
}

function loadProfile() {
  if (!currentUser) return;

  document.getElementById('p-username').textContent = escapeHtml(currentUser.username);
  document.getElementById('p-gender').textContent = currentUser.gender === 'male' ? '男' : '女';
  document.getElementById('p-age').textContent = currentUser.age || '未填写';
  document.getElementById('p-occupation').textContent = currentUser.occupation || '未填写';
  document.getElementById('p-hobbies').textContent = currentUser.hobbies || '未填写';
  document.getElementById('p-bio').textContent = currentUser.bio || '未填写';

  const avatarIcon = document.getElementById('avatar-icon');
  if (currentUser.avatar) {
    avatarIcon.innerHTML = `<img src="${currentUser.avatar}" alt="avatar">`;
  } else {
    avatarIcon.textContent = currentUser.gender === 'female' ? '👩' : '👨';
  }

  document.getElementById('edit-age').value = currentUser.age || '';
  document.getElementById('edit-occupation').value = currentUser.occupation || '';
  document.getElementById('edit-hobbies').value = currentUser.hobbies || '';
  document.getElementById('edit-bio').value = currentUser.bio || '';
  document.getElementById('edit-avatar').value = currentUser.avatar || '';
}

function showProfileEdit() {
  document.getElementById('profile-display').classList.add('hidden');
  document.getElementById('profile-edit-form').classList.remove('hidden');
}

function hideProfileEdit() {
  document.getElementById('profile-display').classList.remove('hidden');
  document.getElementById('profile-edit-form').classList.add('hidden');
  document.getElementById('profile-error').textContent = '';
  document.getElementById('profile-success').textContent = '';
}

function handleProfileUpdate(e) {
  e.preventDefault();

  const profileData = {
    age: document.getElementById('edit-age').value,
    occupation: document.getElementById('edit-occupation').value.trim(),
    hobbies: document.getElementById('edit-hobbies').value.trim(),
    bio: document.getElementById('edit-bio').value.trim(),
    avatar: document.getElementById('edit-avatar').value.trim()
  };

  fetch('/api/user', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profileData)
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        currentUser = data.user;
        document.getElementById('profile-success').textContent = '更新成功！';
        document.getElementById('profile-error').textContent = '';
        loadProfile();
        setTimeout(() => {
          hideProfileEdit();
        }, 1000);
      } else {
        document.getElementById('profile-error').textContent = data.message;
      }
    })
    .catch(() => {
      document.getElementById('profile-error').textContent = '更新失败，请稍后重试';
    });
}

function loadVideosPage() {
  fetch('/api/videos')
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        renderVideos(data.oppositeVideos, 'opposite');
        renderVideos(data.myVideos, 'my');
      }
    })
    .catch(console.error);
}

function renderVideos(videos, type) {
  const listId = type === 'opposite' ? 'opposite-videos-list' : 'my-videos-list';
  const emptyId = type === 'opposite' ? 'opposite-videos-empty' : 'my-videos-empty';
  
  const list = document.getElementById(listId);
  const empty = document.getElementById(emptyId);

  if (!videos || videos.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  
  list.innerHTML = videos.map(video => `
    <div class="video-card">
      <div class="video-player">
        <video controls preload="metadata">
          <source src="${video.path}" type="video/mp4">
          您的浏览器不支持视频播放
        </video>
      </div>
      <div class="video-info">
        <div class="video-title">${escapeHtml(video.title)}</div>
        ${type === 'opposite' ? `<div class="video-author">发布者：${escapeHtml(video.username)}</div>` : ''}
        <div class="video-date">${formatDate(video.createdAt)}</div>
      </div>
    </div>
  `).join('');
}

function handleVideoUpload(e) {
  e.preventDefault();
  
  const fileInput = document.getElementById('video-file');
  const titleInput = document.getElementById('video-title');
  
  if (!fileInput.files[0]) {
    document.getElementById('video-error').textContent = '请选择视频文件';
    return;
  }

  const formData = new FormData();
  formData.append('video', fileInput.files[0]);
  formData.append('title', titleInput.value || '我的视频');

  fetch('/api/upload/video', {
    method: 'POST',
    body: formData
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        document.getElementById('video-error').textContent = '';
        document.getElementById('video-success').textContent = '上传成功！';
        fileInput.value = '';
        titleInput.value = '';
        loadVideosPage();
        setTimeout(() => {
          document.getElementById('video-success').textContent = '';
        }, 3000);
      } else {
        document.getElementById('video-error').textContent = data.message;
      }
    })
    .catch(() => {
      document.getElementById('video-error').textContent = '上传失败，请稍后重试';
    });
}

function loadNotifications() {
  fetch('/api/notifications')
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        updateNotificationBadge(data.unreadCount);
        renderNotifications(data.notifications);
      }
    })
    .catch(console.error);
}

function updateNotificationBadge(count) {
  const badge = document.getElementById('notification-badge');
  if (count > 0) {
    badge.textContent = count > 99 ? '99+' : count;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function renderNotifications(notifications) {
  const list = document.getElementById('notification-list');
  const empty = document.getElementById('notification-empty');

  if (!notifications || notifications.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  
  list.innerHTML = notifications.map(n => `
    <div class="notification-item ${n.read ? '' : 'unread'}" 
         onclick="markNotificationAsRead('${n.id}')">
      <div class="notification-title">
        ${escapeHtml(n.fromUsername)} 关注了你！
      </div>
      <div class="notification-time">${formatDate(n.createdAt)}</div>
    </div>
  `).join('');
}

function markNotificationAsRead(notificationId) {
  fetch(`/api/notifications/${notificationId}/read`, { method: 'PUT' })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        loadNotifications();
      }
    })
    .catch(console.error);
}

function showNotificationModal() {
  document.getElementById('notification-modal').classList.remove('hidden');
}

function hideNotificationModal() {
  document.getElementById('notification-modal').classList.add('hidden');
}

function loadConversations() {
  fetch('/api/conversations')
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        renderConversations(data.conversations);
      }
    })
    .catch(console.error);
}

function renderConversations(conversations) {
  const list = document.getElementById('conversations-list');
  const empty = document.getElementById('conversations-empty');

  if (!conversations || conversations.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  
  list.innerHTML = conversations.map(c => `
    <div class="conversation-item" onclick="startChat('${c.userId}', '${escapeHtml(c.user?.username || '用户')}')">
      <div class="conversation-avatar">
        ${c.user?.avatar ? `<img src="${c.user.avatar}" alt="">` : (c.user?.gender === 'female' ? '👩' : '👨')}
      </div>
      <div class="conversation-content">
        <div class="conversation-name">${escapeHtml(c.user?.username || '用户')}</div>
        <div class="conversation-preview">${escapeHtml(c.lastMessage.content)}</div>
      </div>
      <div style="text-align: right;">
        ${c.unreadCount > 0 ? `<div class="conversation-unread">${c.unreadCount}</div>` : ''}
        <div class="conversation-time">${formatDate(c.lastMessage.createdAt)}</div>
      </div>
    </div>
  `).join('');
}

function showConversationsView() {
  document.getElementById('conversations-view').classList.remove('hidden');
  document.getElementById('chat-view').classList.add('hidden');
  currentChatUserId = null;
}

function showChatView() {
  document.getElementById('conversations-view').classList.add('hidden');
  document.getElementById('chat-view').classList.remove('hidden');
}

function loadMessages(userId) {
  fetch(`/api/messages/${userId}`)
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        renderMessages(data.messages);
      }
    })
    .catch(console.error);
}

function renderMessages(messages) {
  const container = document.getElementById('chat-messages');

  if (!messages || messages.length === 0) {
    container.innerHTML = '<div style="text-align: center; color: var(--text-light); padding: 40px;">暂无消息，发送第一条消息吧</div>';
    return;
  }

  container.innerHTML = messages.map(m => {
    const isSent = m.fromId === currentUser.id;
    return `
      <div class="message ${isSent ? 'sent' : 'received'}">
        <div class="message-avatar">
          ${isSent ? (currentUser.gender === 'female' ? '👩' : '👨') : '👤'}
        </div>
        <div>
          <div class="message-content">${escapeHtml(m.content)}</div>
          <div class="message-time">${formatTime(m.createdAt)}</div>
        </div>
      </div>
    `;
  }).join('');

  container.scrollTop = container.scrollHeight;
}

function handleSendMessage(e) {
  e.preventDefault();
  
  const input = document.getElementById('chat-input');
  const content = input.value.trim();
  
  if (!content || !currentChatUserId) return;

  fetch(`/api/messages/${currentChatUserId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        input.value = '';
        loadMessages(currentChatUserId);
      }
    })
    .catch(console.error);
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前';
  if (diff < 604800000) return Math.floor(diff / 86400000) + '天前';
  
  return date.toLocaleDateString('zh-CN');
}

function formatTime(dateString) {
  const date = new Date(dateString);
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

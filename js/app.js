const STORAGE = {
  users: 'bb_users',
  currentUser: 'bb_currentUser',
  announcements: 'bb_announcements',
  publicChat: 'bb_publicChat',
  staffChat: 'bb_staffChat'
};

const CODES = {
  adminArea: 'BasketBros0811',
  roleGrant: 'Jaiden0811'
};

const pageName = document.body.dataset.page;
let currentUser = null;
let staffAccess = false;
let canvas, ctx, gameState;

window.addEventListener('DOMContentLoaded', initApp);

function initApp() {
  ensureStorage();
  currentUser = getCurrentUser();
  updateHeader();
  if (pageName === 'login') initLoginPage();
  if (pageName === 'chat') initChatPage();
  if (pageName === 'announcements') renderAnnouncements();
  if (pageName === 'users') renderUsersPage();
  if (pageName === 'profile') renderProfilePage();
  if (pageName === 'staff') initStaffPage();
  if (pageName === 'game') initGamePage();
}

function ensureStorage() {
  if (!load(STORAGE.users)) save(STORAGE.users, []);
  if (!load(STORAGE.publicChat)) save(STORAGE.publicChat, []);
  if (!load(STORAGE.staffChat)) save(STORAGE.staffChat, []);
  if (!load(STORAGE.announcements)) {
    save(STORAGE.announcements, [
      {
        title: 'Welcome to BasketBros',
        body: 'This is your basketball hub. Create an account, explore the mini game, and join the community chat.',
        author: 'System',
        createdAt: Date.now()
      }
    ]);
  }
}

function load(key) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getUsers() {
  return load(STORAGE.users) || [];
}

function getCurrentUserName() {
  return localStorage.getItem(STORAGE.currentUser);
}

function getCurrentUser() {
  const username = getCurrentUserName();
  if (!username) return null;
  return getUsers().find(user => user.username === username) || null;
}

function updateCurrentUser(user) {
  if (user) localStorage.setItem(STORAGE.currentUser, user.username);
  else localStorage.removeItem(STORAGE.currentUser);
  currentUser = getCurrentUser();
  updateHeader();
}

function updateHeader() {
  const label = document.getElementById('user-label');
  const signOut = document.getElementById('sign-out-btn');
  if (label) {
    label.textContent = currentUser ? `Signed in as ${currentUser.displayName || currentUser.username}` : 'Guest';
  }
  if (signOut) {
    signOut.hidden = !currentUser;
    signOut.onclick = event => {
      event.preventDefault();
      updateCurrentUser(null);
      window.location.href = 'login.html';
    };
  }
}

function initLoginPage() {
  const signInForm = document.getElementById('signin-form');
  const signUpForm = document.getElementById('signup-form');
  const feedback = document.getElementById('auth-feedback');

  if (currentUser) {
    feedback.textContent = 'You are already signed in. Visit any page to continue.';
    return;
  }

  signInForm.addEventListener('submit', event => {
    event.preventDefault();
    const username = document.getElementById('signin-username').value.trim();
    const password = document.getElementById('signin-password').value;
    const user = getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user || user.password !== password) {
      feedback.textContent = 'Invalid username or password. Please try again.';
      return;
    }
    updateCurrentUser(user);
    feedback.textContent = 'Signed in successfully. Redirecting...';
    setTimeout(() => window.location.href = 'index.html', 600);
  });

  signUpForm.addEventListener('submit', event => {
    event.preventDefault();
    const username = document.getElementById('signup-username').value.trim();
    const password = document.getElementById('signup-password').value;
    if (!username || !password) {
      feedback.textContent = 'Enter a username and password.';
      return;
    }
    const existing = getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
    if (existing) {
      feedback.textContent = 'That username is already taken. Choose a different name.';
      return;
    }
    const user = {
      username,
      password,
      displayName: username,
      favoritePosition: 'Point Guard',
      bio: 'Basketball fan ready to play.',
      roles: [],
      warnings: 0,
      createdAt: Date.now()
    };
    const users = getUsers();
    users.push(user);
    save(STORAGE.users, users);
    updateCurrentUser(user);
    feedback.textContent = 'Account created successfully. Redirecting to home...';
    setTimeout(() => window.location.href = 'index.html', 700);
  });
}

function initChatPage() {
  const chatBoard = document.getElementById('chat-board');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const loginMessage = document.getElementById('chat-login-message');

  renderChatMessages();

  if (!currentUser) {
    chatForm.hidden = true;
    loginMessage.textContent = 'Sign in to send messages and join the conversation.';
    return;
  }

  chatForm.hidden = false;
  loginMessage.textContent = '';
  chatForm.addEventListener('submit', event => {
    event.preventDefault();
    const message = chatInput.value.trim();
    if (!message) return;
    const chat = load(STORAGE.publicChat);
    chat.push({ author: currentUser.displayName || currentUser.username, message, createdAt: Date.now() });
    save(STORAGE.publicChat, chat);
    chatInput.value = '';
    renderChatMessages();
  });
}

function renderChatMessages() {
  const chatBoard = document.getElementById('chat-board');
  if (!chatBoard) return;
  const messages = load(STORAGE.publicChat) || [];
  chatBoard.innerHTML = messages.slice(-40).reverse().map(msg => {
    return `<div class="chat-message"><strong>${escapeHtml(msg.author)}</strong><p>${escapeHtml(msg.message)}</p><span>${formatTimestamp(msg.createdAt)}</span></div>`;
  }).join('');
}

function renderAnnouncements() {
  const list = document.getElementById('announcement-list');
  if (!list) return;
  const items = load(STORAGE.announcements) || [];
  list.innerHTML = items.sort((a, b) => b.createdAt - a.createdAt).map(item => {
    return `<div class="announcement-item"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.body)}</p><footer>${escapeHtml(item.author)} • ${formatTimestamp(item.createdAt)}</footer></div>`;
  }).join('');
}

function renderUsersPage() {
  const container = document.getElementById('user-directory');
  const note = document.getElementById('user-actions-note');
  if (!container) return;
  const users = getUsers();
  const isAdmin = currentUser && currentUser.roles.includes('administrative team');
  if (note) {
    note.textContent = isAdmin ? 'You are a staff member. You can warn players and grant roles with the staff code.' : 'Sign in with the administrative team role to manage members and assign roles.';
  }
  container.innerHTML = users.map(user => {
    const roleLabel = user.roles.length ? user.roles.join(', ') : 'Member';
    return `<div class="user-card"><strong>${escapeHtml(user.displayName || user.username)}</strong><p><strong>Username:</strong> ${escapeHtml(user.username)}</p><p><strong>Roles:</strong> ${escapeHtml(roleLabel)}</p><p><strong>Warnings:</strong> ${user.warnings}</p><p><strong>Bio:</strong> ${escapeHtml(user.bio || 'No bio yet.')}</p><div class="card-actions">${isAdmin ? `<button class="button small" data-action="warn" data-user="${escapeHtml(user.username)}">Warn</button><button class="button small" data-action="grant" data-user="${escapeHtml(user.username)}">Give Role</button>` : ''}</div></div>`;
  }).join('');

  if (isAdmin) {
    container.querySelectorAll('[data-action="warn"]').forEach(button => {
      button.addEventListener('click', () => handleWarn(button.dataset.user));
    });
    container.querySelectorAll('[data-action="grant"]').forEach(button => {
      button.addEventListener('click', () => handleRoleGrant(button.dataset.user));
    });
  }
}

function handleWarn(username) {
  if (!currentUser || !currentUser.roles.includes('administrative team')) return;
  const users = getUsers();
  const target = users.find(user => user.username === username);
  if (!target) return;
  target.warnings = (target.warnings || 0) + 1;
  save(STORAGE.users, users);
  renderUsersPage();
  alert(`${target.displayName || target.username} has been warned. Total warnings: ${target.warnings}`);
}

function handleRoleGrant(username) {
  if (!currentUser || !currentUser.roles.includes('administrative team')) return;
  const role = prompt('Enter the role to grant to this member.');
  if (!role) return;
  const code = prompt('Enter the role grant code.');
  if (code !== CODES.roleGrant) {
    alert('Incorrect role grant code.');
    return;
  }
  const users = getUsers();
  const target = users.find(user => user.username === username);
  if (!target) return;
  if (!target.roles.includes(role)) {
    target.roles.push(role);
    save(STORAGE.users, users);
    renderUsersPage();
    alert(`${role} role granted to ${target.displayName || target.username}.`);
  } else {
    alert(`${target.displayName || target.username} already has that role.`);
  }
}

function renderProfilePage() {
  const container = document.getElementById('profile-form-container');
  const summary = document.getElementById('profile-summary');
  if (!container || !summary) return;
  if (!currentUser) {
    container.innerHTML = '<p>Please sign in to customize your profile and save your details.</p>';
    summary.innerHTML = '';
    return;
  }
  container.innerHTML = `<form id="profile-form" class="profile-form"><label for="display-name">Display Name</label><input type="text" id="display-name" value="${escapeHtml(currentUser.displayName)}" required><label for="favorite-position">Favorite Position</label><input type="text" id="favorite-position" value="${escapeHtml(currentUser.favoritePosition)}"><label for="profile-bio">Bio</label><textarea id="profile-bio" rows="4">${escapeHtml(currentUser.bio)}</textarea><button type="submit" class="button accent">Save Profile</button></form><div id="profile-update-message" class="notice"></div>`;
  renderProfileSummary();
  document.getElementById('profile-form').addEventListener('submit', event => {
    event.preventDefault();
    const displayName = document.getElementById('display-name').value.trim();
    const favoritePosition = document.getElementById('favorite-position').value.trim();
    const bio = document.getElementById('profile-bio').value.trim();
    const users = getUsers();
    const user = users.find(u => u.username === currentUser.username);
    user.displayName = displayName || currentUser.username;
    user.favoritePosition = favoritePosition || 'Point Guard';
    user.bio = bio || 'Basketball fan ready to play.';
    save(STORAGE.users, users);
    updateCurrentUser(user);
    renderProfileSummary();
    document.getElementById('profile-update-message').textContent = 'Profile saved successfully.';
  });
}

function renderProfileSummary() {
  const summary = document.getElementById('profile-summary');
  if (!summary || !currentUser) return;
  summary.innerHTML = `<h2>Your Profile</h2><p><strong>${escapeHtml(currentUser.displayName || currentUser.username)}</strong></p><p><strong>Favorite Position:</strong> ${escapeHtml(currentUser.favoritePosition || 'Point Guard')}</p><p><strong>Bio:</strong> ${escapeHtml(currentUser.bio || 'Basketball fan ready to play.')}</p><p><strong>Roles:</strong> ${currentUser.roles.length ? escapeHtml(currentUser.roles.join(', ')) : 'Member'}</p><p><strong>Warnings:</strong> ${currentUser.warnings || 0}</p>`;
}

function initStaffPage() {
  const codeInput = document.getElementById('staff-code');
  const enterButton = document.getElementById('staff-enter-btn');
  const message = document.getElementById('staff-message');
  const workspace = document.getElementById('staff-workspace');
  const staffForm = document.getElementById('staff-chat-form');
  const staffInput = document.getElementById('staff-chat-input');
  const announcementForm = document.getElementById('staff-announcement-form');

  staffAccess = sessionStorage.getItem('bb_staffAccess') === 'true';
  if (staffAccess) {
    showStaffWorkspace(true);
  }

  if (enterButton) {
    enterButton.addEventListener('click', event => {
      event.preventDefault();
      if (!currentUser) {
        message.textContent = 'Please sign in before entering the staff area.';
        return;
      }
      if (codeInput.value.trim() !== CODES.adminArea) {
        message.textContent = 'Incorrect team code. Please try again.';
        return;
      }
      staffAccess = true;
      sessionStorage.setItem('bb_staffAccess', 'true');
      message.textContent = 'Staff area unlocked. Welcome to the administrative team zone.';
      showStaffWorkspace(true);
      renderStaffChat();
    });
  }

  if (staffForm) {
    staffForm.addEventListener('submit', event => {
      event.preventDefault();
      if (!currentUser || !staffAccess) return;
      const text = staffInput.value.trim();
      if (!text) return;
      const chat = load(STORAGE.staffChat);
      chat.push({ author: currentUser.displayName || currentUser.username, message: text, createdAt: Date.now() });
      save(STORAGE.staffChat, chat);
      staffInput.value = '';
      renderStaffChat();
    });
  }

  if (announcementForm) {
    announcementForm.addEventListener('submit', event => {
      event.preventDefault();
      if (!currentUser || !staffAccess) return;
      if (!currentUser.roles.includes('administrative team')) {
        message.textContent = 'Only administrative team members can post announcements.';
        return;
      }
      const title = document.getElementById('announcement-title').value.trim();
      const body = document.getElementById('announcement-body').value.trim();
      if (!title || !body) return;
      const announcements = load(STORAGE.announcements);
      announcements.push({ title, body, author: currentUser.displayName || currentUser.username, createdAt: Date.now() });
      save(STORAGE.announcements, announcements);
      document.getElementById('announcement-title').value = '';
      document.getElementById('announcement-body').value = '';
      message.textContent = 'Announcement published. It is now visible on the announcements page.';
      renderAnnouncements();
    });
  }

  renderStaffChat();
}

function showStaffWorkspace(show) {
  const workspace = document.getElementById('staff-workspace');
  if (workspace) workspace.classList.toggle('hidden', !show);
}

function renderStaffChat() {
  const board = document.getElementById('staff-chat-board');
  if (!board) return;
  const messages = load(STORAGE.staffChat) || [];
  board.innerHTML = messages.slice(-40).reverse().map(msg => {
    return `<div class="chat-message"><strong>${escapeHtml(msg.author)}</strong><p>${escapeHtml(msg.message)}</p><span>${formatTimestamp(msg.createdAt)}</span></div>`;
  }).join('');
}

function initGamePage() {
  canvas = document.getElementById('basket-game-canvas');
  if (!canvas) return;
  ctx = canvas.getContext('2d');
  const shootButton = document.getElementById('game-shoot');
  const resetButton = document.getElementById('game-reset');

  gameState = {
    made: 0,
    missed: 0,
    streak: 0,
    ball: { x: 140, y: 340, radius: 14, moving: false, vx: 0, vy: 0, timer: 0 }
  };

  shootButton.addEventListener('click', event => {
    event.preventDefault();
    if (gameState.ball.moving) return;
    shootBasket();
  });

  resetButton.addEventListener('click', event => {
    event.preventDefault();
    resetGame();
  });

  animateGame();
  updateGameStatus('Press Shoot to launch the ball toward the hoop.');
}

function shootBasket() {
  const power = 12 + Math.random() * 4;
  const angle = Math.PI * (0.8 + Math.random() * 0.24);
  gameState.ball.vx = power * Math.cos(angle);
  gameState.ball.vy = -power * Math.sin(angle);
  gameState.ball.moving = true;
  gameState.ball.timer = 0;
  updateGameStatus('The shot is on the way...');
}

function resetGame() {
  gameState.made = 0;
  gameState.missed = 0;
  gameState.streak = 0;
  gameState.ball.x = 140;
  gameState.ball.y = 340;
  gameState.ball.moving = false;
  updateScoreboard();
  updateGameStatus('Game reset. Ready for a new shot.');
}

function animateGame() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawCourt();
  drawBall();

  if (gameState.ball.moving) {
    gameState.ball.x += gameState.ball.vx;
    gameState.ball.y += gameState.ball.vy;
    gameState.ball.vy += 0.42;
    gameState.ball.timer += 1;
    if (gameState.ball.y > 390 || gameState.ball.x > 760 || gameState.ball.x < 0) {
      gameState.ball.moving = false;
      const made = Math.random() * 100 < 55 + Math.min(gameState.streak * 3, 22);
      if (made) {
        gameState.made += 1;
        gameState.streak += 1;
        updateGameStatus('Swoosh! Nice shot!');
      } else {
        gameState.missed += 1;
        gameState.streak = 0;
        updateGameStatus('Missed the rim. Step back and try again.');
      }
      gameState.ball.x = 140;
      gameState.ball.y = 340;
      updateScoreboard();
    }
  }

  requestAnimationFrame(animateGame);
}

function drawCourt() {
  ctx.fillStyle = '#06121d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(255, 127, 17, 0.08)';
  ctx.fillRect(0, 320, canvas.width, 100);
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.moveTo(120, 340);
  ctx.lineTo(120, 80);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = '#ff7f11';
  ctx.lineWidth = 4;
  ctx.rect(560, 100, 90, 190);
  ctx.stroke();
  ctx.fillStyle = '#ff7f11';
  ctx.fillRect(620, 120, 10, 8);
  ctx.beginPath();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.arc(620, 150, 18, 0, Math.PI, true);
  ctx.stroke();
}

function drawBall() {
  ctx.beginPath();
  ctx.fillStyle = '#ff9f3b';
  ctx.arc(gameState.ball.x, gameState.ball.y, gameState.ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#431c09';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function updateScoreboard() {
  document.getElementById('score-made').textContent = gameState.made;
  document.getElementById('score-missed').textContent = gameState.missed;
  document.getElementById('score-streak').textContent = gameState.streak;
}

function updateGameStatus(text) {
  const element = document.getElementById('game-message');
  if (element) element.textContent = text;
  updateScoreboard();
}

function formatTimestamp(ts) {
  const date = new Date(ts);
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function escapeHtml(value) {
  if (!value && value !== 0) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

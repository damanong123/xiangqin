const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const { readData, writeData } = require('./utils');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'xiangqin-secret-key-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

const uploadDir = path.join(__dirname, 'public', 'uploads');
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const fs = require('fs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({ storage });

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, message: '请先登录' });
  }
  next();
};

app.post('/api/register', async (req, res) => {
  try {
    const { username, password, gender, age, occupation, hobbies, bio } = req.body;
    
    if (!username || !password || !gender) {
      return res.status(400).json({ success: false, message: '请填写必填信息' });
    }

    const users = readData('users.json');
    const existingUser = users.find(u => u.username === username && u.gender === gender);
    
    if (existingUser) {
      const genderText = gender === 'male' ? '男' : '女';
      return res.status(400).json({ success: false, message: `用户名 "${username}" (${genderText}) 已存在` });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const newUser = {
      id: uuidv4(),
      username,
      password: hashedPassword,
      gender,
      age: parseInt(age) || 0,
      occupation: occupation || '',
      hobbies: hobbies || '',
      bio: bio || '',
      avatar: '',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeData('users.json', users);

    res.json({ success: true, message: '注册成功' });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ success: false, message: '注册失败' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password, gender } = req.body;
    
    if (!username || !password || !gender) {
      return res.status(400).json({ success: false, message: '请填写用户名、密码和选择性别' });
    }

    const users = readData('users.json');
    const user = users.find(u => u.username === username && u.gender === gender);
    
    if (!user) {
      const genderText = gender === 'male' ? '男' : '女';
      return res.status(400).json({ success: false, message: `用户名 "${username}" (${genderText}) 不存在或密码错误` });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const genderText = gender === 'male' ? '男' : '女';
      return res.status(400).json({ success: false, message: `用户名 "${username}" (${genderText}) 不存在或密码错误` });
    }

    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.gender = user.gender;

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        gender: user.gender,
        age: user.age,
        occupation: user.occupation,
        hobbies: user.hobbies,
        bio: user.bio,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ success: false, message: '登录失败' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/user', requireAuth, (req, res) => {
  const users = readData('users.json');
  const user = users.find(u => u.id === req.session.userId);
  
  if (!user) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      username: user.username,
      gender: user.gender,
      age: user.age,
      occupation: user.occupation,
      hobbies: user.hobbies,
      bio: user.bio,
      avatar: user.avatar
    }
  });
});

app.put('/api/user', requireAuth, (req, res) => {
  try {
    const { age, occupation, hobbies, bio, avatar } = req.body;
    const users = readData('users.json');
    const userIndex = users.findIndex(u => u.id === req.session.userId);
    
    if (userIndex === -1) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }

    if (age !== undefined) users[userIndex].age = parseInt(age);
    if (occupation !== undefined) users[userIndex].occupation = occupation;
    if (hobbies !== undefined) users[userIndex].hobbies = hobbies;
    if (bio !== undefined) users[userIndex].bio = bio;
    if (avatar !== undefined) users[userIndex].avatar = avatar;

    writeData('users.json', users);

    res.json({
      success: true,
      user: {
        id: users[userIndex].id,
        username: users[userIndex].username,
        gender: users[userIndex].gender,
        age: users[userIndex].age,
        occupation: users[userIndex].occupation,
        hobbies: users[userIndex].hobbies,
        bio: users[userIndex].bio,
        avatar: users[userIndex].avatar
      }
    });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.status(500).json({ success: false, message: '更新失败' });
  }
});

app.get('/api/discover', requireAuth, (req, res) => {
  const users = readData('users.json');
  const currentUser = users.find(u => u.id === req.session.userId);
  
  if (!currentUser) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }

  const targetGender = currentUser.gender === 'male' ? 'female' : 'male';
  const oppositeUsers = users.filter(u => u.gender === targetGender && u.id !== currentUser.id);

  const follows = readData('follows.json');
  
  const usersWithFollowStatus = oppositeUsers.map(user => {
    const isFollowed = follows.some(f => f.followerId === currentUser.id && f.followingId === user.id);
    return {
      id: user.id,
      username: user.username,
      gender: user.gender,
      age: user.age,
      occupation: user.occupation,
      hobbies: user.hobbies,
      bio: user.bio,
      avatar: user.avatar,
      isFollowed
    };
  });

  res.json({
    success: true,
    users: usersWithFollowStatus,
    currentGender: currentUser.gender
  });
});

app.post('/api/follow/:userId', requireAuth, (req, res) => {
  try {
    const { userId } = req.params;
    const users = readData('users.json');
    
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: '目标用户不存在' });
    }

    const follows = readData('follows.json');
    const existingFollow = follows.find(
      f => f.followerId === req.session.userId && f.followingId === userId
    );

    if (existingFollow) {
      return res.status(400).json({ success: false, message: '已经关注了该用户' });
    }

    const newFollow = {
      id: uuidv4(),
      followerId: req.session.userId,
      followingId: userId,
      createdAt: new Date().toISOString()
    };

    follows.push(newFollow);
    writeData('follows.json', follows);

    const notifications = readData('notifications.json');
    const newNotification = {
      id: uuidv4(),
      userId: userId,
      fromUserId: req.session.userId,
      fromUsername: req.session.username,
      type: 'follow',
      read: false,
      createdAt: new Date().toISOString()
    };

    notifications.push(newNotification);
    writeData('notifications.json', notifications);

    res.json({ success: true, message: '关注成功' });
  } catch (error) {
    console.error('关注错误:', error);
    res.status(500).json({ success: false, message: '关注失败' });
  }
});

app.delete('/api/follow/:userId', requireAuth, (req, res) => {
  try {
    const { userId } = req.params;
    const follows = readData('follows.json');
    
    const followIndex = follows.findIndex(
      f => f.followerId === req.session.userId && f.followingId === userId
    );

    if (followIndex === -1) {
      return res.status(400).json({ success: false, message: '未关注该用户' });
    }

    follows.splice(followIndex, 1);
    writeData('follows.json', follows);

    res.json({ success: true, message: '取消关注成功' });
  } catch (error) {
    console.error('取消关注错误:', error);
    res.status(500).json({ success: false, message: '取消关注失败' });
  }
});

app.get('/api/notifications', requireAuth, (req, res) => {
  const notifications = readData('notifications.json');
  const myNotifications = notifications
    .filter(n => n.userId === req.session.userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const unreadCount = myNotifications.filter(n => !n.read).length;

  res.json({
    success: true,
    notifications: myNotifications,
    unreadCount
  });
});

app.put('/api/notifications/:id/read', requireAuth, (req, res) => {
  const notifications = readData('notifications.json');
  const notification = notifications.find(n => n.id === req.params.id && n.userId === req.session.userId);
  
  if (!notification) {
    return res.status(404).json({ success: false, message: '通知不存在' });
  }

  notification.read = true;
  writeData('notifications.json', notifications);

  res.json({ success: true });
});

app.post('/api/upload/video', requireAuth, upload.single('video'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请选择视频文件' });
    }

    const videos = readData('videos.json');
    const newVideo = {
      id: uuidv4(),
      userId: req.session.userId,
      username: req.session.username,
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: `/uploads/${req.file.filename}`,
      title: req.body.title || '我的视频',
      createdAt: new Date().toISOString()
    };

    videos.push(newVideo);
    writeData('videos.json', videos);

    res.json({
      success: true,
      video: newVideo
    });
  } catch (error) {
    console.error('上传视频错误:', error);
    res.status(500).json({ success: false, message: '上传失败' });
  }
});

app.get('/api/videos', requireAuth, (req, res) => {
  const videos = readData('videos.json');
  const users = readData('users.json');
  const currentUser = users.find(u => u.id === req.session.userId);
  
  if (!currentUser) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }

  const targetGender = currentUser.gender === 'male' ? 'female' : 'male';
  const targetUserIds = users.filter(u => u.gender === targetGender).map(u => u.id);
  
  const oppositeVideos = videos
    .filter(v => targetUserIds.includes(v.userId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const myVideos = videos
    .filter(v => v.userId === req.session.userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    success: true,
    oppositeVideos,
    myVideos
  });
});

app.get('/api/messages/:userId', requireAuth, (req, res) => {
  const { userId } = req.params;
  const messages = readData('messages.json');
  
  const conversation = messages.filter(m => 
    (m.fromId === req.session.userId && m.toId === userId) ||
    (m.fromId === userId && m.toId === req.session.userId)
  ).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const users = readData('users.json');
  const otherUser = users.find(u => u.id === userId);

  res.json({
    success: true,
    messages: conversation,
    otherUser: otherUser ? {
      id: otherUser.id,
      username: otherUser.username,
      avatar: otherUser.avatar
    } : null
  });
});

app.post('/api/messages/:userId', requireAuth, (req, res) => {
  try {
    const { userId } = req.params;
    const { content } = req.body;
    
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: '消息内容不能为空' });
    }

    const users = readData('users.json');
    const targetUser = users.find(u => u.id === userId);
    
    if (!targetUser) {
      return res.status(404).json({ success: false, message: '目标用户不存在' });
    }

    const messages = readData('messages.json');
    const newMessage = {
      id: uuidv4(),
      fromId: req.session.userId,
      fromUsername: req.session.username,
      toId: userId,
      toUsername: targetUser.username,
      content: content.trim(),
      read: false,
      createdAt: new Date().toISOString()
    };

    messages.push(newMessage);
    writeData('messages.json', messages);

    res.json({
      success: true,
      message: newMessage
    });
  } catch (error) {
    console.error('发送消息错误:', error);
    res.status(500).json({ success: false, message: '发送失败' });
  }
});

app.get('/api/conversations', requireAuth, (req, res) => {
  const messages = readData('messages.json');
  const users = readData('users.json');
  
  const myMessages = messages.filter(m => 
    m.fromId === req.session.userId || m.toId === req.session.userId
  );

  const conversationsMap = {};
  
  myMessages.forEach(m => {
    const otherId = m.fromId === req.session.userId ? m.toId : m.fromId;
    if (!conversationsMap[otherId] || new Date(m.createdAt) > new Date(conversationsMap[otherId].lastMessage.createdAt)) {
      conversationsMap[otherId] = {
        userId: otherId,
        lastMessage: m,
        unreadCount: 0
      };
    }
  });

  myMessages.forEach(m => {
    if (m.toId === req.session.userId && !m.read) {
      const otherId = m.fromId;
      if (conversationsMap[otherId]) {
        conversationsMap[otherId].unreadCount++;
      }
    }
  });

  const conversations = Object.values(conversationsMap)
    .map(c => {
      const user = users.find(u => u.id === c.userId);
      return {
        ...c,
        user: user ? {
          id: user.id,
          username: user.username,
          avatar: user.avatar,
          gender: user.gender
        } : null
      };
    })
    .sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));

  res.json({
    success: true,
    conversations
  });
});

app.listen(PORT, () => {
  console.log(`相亲应用服务器运行在 http://localhost:${PORT}`);
});

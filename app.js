// ChatConnect Pro - Ultimate Messaging Application
class ChatApp {
    constructor() {
        this.currentUser = null;
        this.chatRoom = 'global';
        this.messagesRef = null;
        this.usersRef = null;
        this.typingTimeout = null;
        this.isRecording = false;
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.replyingTo = null;
        this.html5QrcodeScanner = null;
        this.settings = {
            darkMode: false,
            soundNotifications: true,
            pushNotifications: true,
            readReceipts: true,
            typingIndicator: true
        };
        
        this.init();
    }

    async init() {
        try {
            // Initialize Firebase
            this.initFirebase();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Load user settings
            this.loadSettings();
            
            // Generate user ID
            this.currentUser = this.generateUserId();
            
            // Show splash screen then initialize app
            await this.showSplashScreen();
            this.initializeApp();
            
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showToast('Failed to initialize application', 'error');
        }
    }

    initFirebase() {
        const firebaseConfig = {
            apiKey: "AIzaSyDQE6yziKiNAskJ9w5NR2HESOYsuFR3BEg",
            authDomain: "rohit-f3b5d.firebaseapp.com",
            databaseURL: "https://chat-app-demo-12345-default-rtdb.firebaseio.com",
            projectId: "rohit-f3b5d",
            storageBucket: "rohit-f3b5d.firebasestorage.app",
            messagingSenderId: "554226401777",
            appId: "1:554226401777:web:031d1acaed12b26e650450"
        };

        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }

        this.database = firebase.database();
        this.storage = firebase.storage();
        this.messagesRef = this.database.ref(`messages/${this.chatRoom}`);
        this.usersRef = this.database.ref(`users/${this.chatRoom}`);
    }

    generateUserId() {
        return 'user_' + Math.random().toString(36).substr(2, 9);
    }

    async showSplashScreen() {
        return new Promise(resolve => {
            setTimeout(() => {
                document.getElementById('splash-screen').style.display = 'none';
                document.getElementById('main-app').classList.remove('hidden');
                resolve();
            }, 3500);
        });
    }

    initializeApp() {
        // Set user online
        this.setUserOnline();
        
        // Setup real-time listeners
        this.setupMessageListener();
        this.setupUserListener();
        this.setupTypingListener();
        
        // Initialize QR functionality
        this.setupQRFunctionality();
        
        // Auto-resize message input
        this.setupAutoResize();
        
        // Check for room parameter in URL
        this.checkUrlParams();
        
        // Request notification permission
        this.requestNotificationPermission();
        
        // Setup service worker
        this.setupServiceWorker();
        
        this.showToast('Welcome to ChatConnect Pro!', 'success');
    }

    setupEventListeners() {
        // Message sending
        document.getElementById('sendBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('messageInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Typing indicator
        document.getElementById('messageInput').addEventListener('input', () => {
            this.handleTyping();
            this.updateCharCount();
        });

        // Voice recording
        document.getElementById('voiceBtn').addEventListener('click', () => this.toggleVoiceRecording());

        // File upload
        document.getElementById('attachBtn').addEventListener('click', () => this.openFileDialog());
        document.getElementById('fileInput').addEventListener('change', (e) => this.handleFileUpload(e));

        // Drag and drop
        this.setupDragAndDrop();

        // Emoji picker
        document.getElementById('emojiBtn').addEventListener('click', () => this.toggleEmojiPicker());

        // Search functionality
        document.getElementById('searchBtn').addEventListener('click', () => this.toggleSearch());
        document.getElementById('closeSearchBtn').addEventListener('click', () => this.closeSearch());
        document.getElementById('searchInput').addEventListener('input', (e) => this.searchMessages(e.target.value));

        // Settings modal
        document.getElementById('settingsBtn').addEventListener('click', () => this.openSettingsModal());
        document.getElementById('closeSettingsModal').addEventListener('click', () => this.closeModal('settingsModal'));

        // QR modals
        document.getElementById('qrGenerateBtn').addEventListener('click', () => this.generateQRCode());
        document.getElementById('qrScanBtn').addEventListener('click', () => this.openQRScanner());
        document.getElementById('closeQRModal').addEventListener('click', () => this.closeModal('qrModal'));
        document.getElementById('closeScanModal').addEventListener('click', () => this.closeQRScanner());
        document.getElementById('copyLinkBtn').addEventListener('click', () => this.copyRoomLink());

        // Image gallery
        document.getElementById('closeGallery').addEventListener('click', () => this.closeModal('imageGallery'));

        // Reply functionality
        document.getElementById('cancelReply').addEventListener('click', () => this.cancelReply());

        // Scroll to bottom
        document.getElementById('scrollToBottom').addEventListener('click', () => this.scrollToBottom());

        // Settings toggles
        document.getElementById('darkModeToggle').addEventListener('change', (e) => this.toggleDarkMode(e.target.checked));
        document.getElementById('soundToggle').addEventListener('change', (e) => this.updateSetting('soundNotifications', e.target.checked));
        document.getElementById('pushToggle').addEventListener('change', (e) => this.updateSetting('pushNotifications', e.target.checked));
        document.getElementById('readReceiptsToggle').addEventListener('change', (e) => this.updateSetting('readReceipts', e.target.checked));
        document.getElementById('typingIndicatorToggle').addEventListener('change', (e) => this.updateSetting('typingIndicator', e.target.checked));

        // Username input
        document.getElementById('usernameInput').addEventListener('input', (e) => this.updateUsername(e.target.value));

        // Modal backdrop clicks
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-backdrop')) {
                this.closeAllModals();
            }
        });

        // Click outside to close elements
        document.addEventListener('click', (e) => {
            const emojiPicker = document.getElementById('emojiPicker');
            const emojiBtn = document.getElementById('emojiBtn');
            
            if (!emojiPicker.contains(e.target) && !emojiBtn.contains(e.target)) {
                emojiPicker.classList.add('hidden');
            }
        });

        // Scroll detection for scroll-to-bottom button
        document.getElementById('messagesScroll').addEventListener('scroll', () => this.handleScroll());

        // Window events
        window.addEventListener('beforeunload', () => this.setUserOffline());
        window.addEventListener('focus', () => this.setUserOnline());
        window.addEventListener('blur', () => this.handleWindowBlur());
    }

    setupDragAndDrop() {
        const dropArea = document.getElementById('messagesContainer');
        const fileDropArea = document.getElementById('fileDropArea');

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropArea.addEventListener(eventName, this.preventDefaults);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            dropArea.addEventListener(eventName, () => {
                fileDropArea.classList.remove('hidden');
                fileDropArea.classList.add('dragover');
            });
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropArea.addEventListener(eventName, () => {
                fileDropArea.classList.remove('dragover');
                setTimeout(() => fileDropArea.classList.add('hidden'), 300);
            });
        });

        dropArea.addEventListener('drop', (e) => this.handleDrop(e));
        fileDropArea.addEventListener('click', () => this.openFileDialog());
    }

    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    handleDrop(e) {
        const files = e.dataTransfer.files;
        this.processFiles([...files]);
    }

    setupAutoResize() {
        const textarea = document.getElementById('messageInput');
        textarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        });
    }

    checkUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const room = urlParams.get('room');
        if (room) {
            this.joinRoom(room);
        }
    }

    async requestNotificationPermission() {
        if ('Notification' in window && 'serviceWorker' in navigator) {
            const permission = await Notification.requestPermission();
            this.settings.pushNotifications = permission === 'granted';
        }
    }

    async setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                await navigator.serviceWorker.register('/sw.js');
            } catch (error) {
                console.log('Service Worker registration failed:', error);
            }
        }
    }

    setupMessageListener() {
        this.messagesRef.limitToLast(50).on('child_added', (snapshot) => {
            const message = snapshot.val();
            message.id = snapshot.key;
            this.displayMessage(message);
            
            if (message.sender !== this.currentUser && this.settings.soundNotifications) {
                this.playNotificationSound();
            }
            
            if (message.sender !== this.currentUser && this.settings.pushNotifications) {
                this.showPushNotification(message);
            }
        });

        this.messagesRef.on('child_changed', (snapshot) => {
            const message = snapshot.val();
            message.id = snapshot.key;
            this.updateMessage(message);
        });
    }

    setupUserListener() {
        this.usersRef.on('value', (snapshot) => {
            const users = snapshot.val() || {};
            const onlineCount = Object.keys(users).length;
            document.querySelector('.online-count').textContent = `${onlineCount} online`;
        });
    }

    setupTypingListener() {
        const typingRef = this.database.ref(`typing/${this.chatRoom}`);
        typingRef.on('value', (snapshot) => {
            const typingUsers = snapshot.val() || {};
            const otherUsersTyping = Object.keys(typingUsers).filter(user => 
                user !== this.currentUser && typingUsers[user]
            );
            
            this.showTypingIndicator(otherUsersTyping);
        });
    }

    setUserOnline() {
        const userRef = this.usersRef.child(this.currentUser);
        userRef.set({
            online: true,
            lastSeen: Date.now(),
            username: this.getUserName()
        });
        
        userRef.onDisconnect().remove();
    }

    setUserOffline() {
        this.usersRef.child(this.currentUser).remove();
        this.database.ref(`typing/${this.chatRoom}/${this.currentUser}`).remove();
    }

    handleTyping() {
        if (!this.settings.typingIndicator) return;
        
        const typingRef = this.database.ref(`typing/${this.chatRoom}/${this.currentUser}`);
        typingRef.set(true);
        
        clearTimeout(this.typingTimeout);
        this.typingTimeout = setTimeout(() => {
            typingRef.remove();
        }, 2000);
    }

    showTypingIndicator(users) {
        const indicator = document.getElementById('typingIndicator');
        if (users.length > 0) {
            const text = users.length === 1 ? 
                `${users[0]} is typing...` : 
                `${users.length} people are typing...`;
            document.querySelector('.typing-text').textContent = text;
            indicator.classList.remove('hidden');
        } else {
            indicator.classList.add('hidden');
        }
    }

    async sendMessage() {
        const input = document.getElementById('messageInput');
        const content = input.value.trim();
        
        if (!content) return;
        
        const message = {
            id: Date.now().toString(),
            sender: this.currentUser,
            senderName: this.getUserName(),
            content: content,
            timestamp: Date.now(),
            type: 'text',
            reactions: {},
            replyTo: this.replyingTo
        };

        try {
            await this.messagesRef.push(message);
            
            // Clear input and reset height
            input.value = '';
            input.style.height = 'auto';
            this.updateCharCount();
            this.cancelReply();
            this.scrollToBottom();
            
            // Clear typing indicator
            this.database.ref(`typing/${this.chatRoom}/${this.currentUser}`).remove();
            
        } catch (error) {
            console.error('Failed to send message:', error);
            this.showToast('Failed to send message', 'error');
        }
    }

    displayMessage(message) {
        const messagesScroll = document.getElementById('messagesScroll');
        const messageElement = this.createMessageElement(message);
        
        messagesScroll.appendChild(messageElement);
        
        // Animate message appearance
        setTimeout(() => {
            messageElement.style.animationPlayState = 'running';
        }, 10);
        
        // Auto scroll if user is at bottom
        if (this.shouldAutoScroll()) {
            this.scrollToBottom();
        } else {
            this.showScrollButton();
        }
    }

    createMessageElement(message) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${message.sender === this.currentUser ? 'own' : 'other'}`;
        messageDiv.dataset.messageId = message.id;
        
        const avatar = this.createAvatar(message.senderName);
        const time = this.formatTime(message.timestamp);
        const isOwn = message.sender === this.currentUser;
        
        let replyHtml = '';
        if (message.replyTo) {
            replyHtml = `
                <div class="message-reply">
                    <div class="reply-line"></div>
                    <div class="reply-content">
                        <span class="reply-sender">${message.replyTo.senderName}</span>
                        <p class="reply-text">${this.truncateText(message.replyTo.content, 50)}</p>
                    </div>
                </div>
            `;
        }
        
        let contentHtml = '';
        if (message.type === 'text') {
            contentHtml = this.formatMessageContent(message.content);
        } else if (message.type === 'image') {
            contentHtml = `<img src="${message.content}" class="message-image" onclick="app.openImageGallery('${message.content}')" alt="Shared image">`;
        } else if (message.type === 'voice') {
            contentHtml = `
                <div class="voice-message">
                    <audio controls>
                        <source src="${message.content}" type="audio/webm">
                    </audio>
                </div>
            `;
        }
        
        messageDiv.innerHTML = `
            <div class="message-bubble">
                ${!isOwn ? `<div class="message-header">
                    ${avatar}
                    <span class="message-sender">${message.senderName}</span>
                    <span class="message-time">${time}</span>
                </div>` : ''}
                ${replyHtml}
                <div class="message-content">${contentHtml}</div>
                ${isOwn ? `<div class="message-status">
                    <span class="message-time">${time}</span>
                    <svg class="status-icon" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                    </svg>
                </div>` : ''}
                <div class="message-actions">
                    <button onclick="app.replyToMessage('${message.id}')" class="action-btn">
                        <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z"/>
                        </svg>
                    </button>
                    <button onclick="app.addReaction('${message.id}', '👍')" class="action-btn">👍</button>
                    <button onclick="app.addReaction('${message.id}', '❤️')" class="action-btn">❤️</button>
                    <button onclick="app.addReaction('${message.id}', '😂')" class="action-btn">😂</button>
                </div>
            </div>
        `;
        
        // Add message context menu
        messageDiv.addEventListener('contextmenu', (e) => this.showMessageContext(e, message));
        
        return messageDiv;
    }

    createAvatar(name) {
        const initial = name ? name.charAt(0).toUpperCase() : 'U';
        const colors = ['#1FB8CD', '#FFC185', '#B4413C', '#5D878F', '#DB4545', '#D2BA4C'];
        const color = colors[name.length % colors.length];
        
        return `<div class="message-avatar" style="background-color: ${color}">${initial}</div>`;
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);
        
        if (diffMins < 1) return 'now';
        if (diffMins < 60) return `${diffMins}m`;
        if (diffHours < 24) return `${diffHours}h`;
        if (diffDays < 7) return `${diffDays}d`;
        
        return date.toLocaleDateString();
    }

    formatMessageContent(content) {
        // Convert URLs to links
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        content = content.replace(urlRegex, '<a href="$1" target="_blank">$1</a>');
        
        // Convert line breaks
        content = content.replace(/\n/g, '<br>');
        
        return content;
    }

    truncateText(text, length) {
        return text.length > length ? text.substring(0, length) + '...' : text;
    }

    shouldAutoScroll() {
        const scroll = document.getElementById('messagesScroll');
        return scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 100;
    }

    showScrollButton() {
        document.getElementById('scrollToBottom').classList.add('visible');
    }

    hideScrollButton() {
        document.getElementById('scrollToBottom').classList.remove('visible');
    }

    scrollToBottom() {
        const scroll = document.getElementById('messagesScroll');
        scroll.scrollTop = scroll.scrollHeight;
        this.hideScrollButton();
    }

    handleScroll() {
        if (this.shouldAutoScroll()) {
            this.hideScrollButton();
        } else {
            this.showScrollButton();
        }
    }

    async toggleVoiceRecording() {
        if (!this.isRecording) {
            await this.startVoiceRecording();
        } else {
            await this.stopVoiceRecording();
        }
    }

    async startVoiceRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.recordedChunks = [];
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };
            
            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
                this.uploadVoiceMessage(blob);
            };
            
            this.mediaRecorder.start();
            this.isRecording = true;
            
            document.getElementById('voiceBtn').classList.add('recording');
            this.showToast('Recording voice message... Click again to stop', 'info');
        } catch (error) {
            console.error('Failed to start recording:', error);
            this.showToast('Failed to access microphone', 'error');
        }
    }

    async stopVoiceRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
            this.isRecording = false;
            
            document.getElementById('voiceBtn').classList.remove('recording');
        }
    }

    async uploadVoiceMessage(blob) {
        try {
            // Create a data URL for the voice message (simulated upload)
            const reader = new FileReader();
            reader.onload = async () => {
                const message = {
                    sender: this.currentUser,
                    senderName: this.getUserName(),
                    content: reader.result,
                    timestamp: Date.now(),
                    type: 'voice'
                };
                
                await this.messagesRef.push(message);
                this.showToast('Voice message sent!', 'success');
            };
            reader.readAsDataURL(blob);
        } catch (error) {
            console.error('Failed to upload voice message:', error);
            this.showToast('Failed to upload voice message', 'error');
        }
    }

    openFileDialog() {
        document.getElementById('fileInput').click();
    }

    handleFileUpload(event) {
        const files = [...event.target.files];
        this.processFiles(files);
        // Clear the input
        event.target.value = '';
    }

    async processFiles(files) {
        for (const file of files) {
            if (file.type.startsWith('image/')) {
                await this.uploadImage(file);
            } else {
                await this.uploadFile(file);
            }
        }
    }

    async uploadImage(file) {
        try {
            // Create a data URL for the image (simulated upload)
            const reader = new FileReader();
            reader.onload = async () => {
                const message = {
                    sender: this.currentUser,
                    senderName: this.getUserName(),
                    content: reader.result,
                    timestamp: Date.now(),
                    type: 'image'
                };
                
                await this.messagesRef.push(message);
                this.showToast('Image sent!', 'success');
            };
            reader.readAsDataURL(file);
        } catch (error) {
            console.error('Failed to upload image:', error);
            this.showToast('Failed to upload image', 'error');
        }
    }

    async uploadFile(file) {
        try {
            const message = {
                sender: this.currentUser,
                senderName: this.getUserName(),
                content: `📎 ${file.name} (${this.formatFileSize(file.size)})`,
                timestamp: Date.now(),
                type: 'file'
            };
            
            await this.messagesRef.push(message);
            this.showToast('File sent!', 'success');
        } catch (error) {
            console.error('Failed to upload file:', error);
            this.showToast('Failed to upload file', 'error');
        }
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    setupQRFunctionality() {
        // QR Code generation is handled by the qrcode.js library
        // QR Code scanning is handled by the html5-qrcode library
    }

    async generateQRCode() {
        try {
            const roomUrl = `${window.location.origin}${window.location.pathname}?room=${this.chatRoom}`;
            const canvas = document.getElementById('qrCanvas');
            
            // Clear canvas first
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Generate QR code with proper options
            await QRCode.toCanvas(canvas, roomUrl, {
                width: 256,
                height: 256,
                margin: 2,
                color: {
                    dark: '#1FB8CD',
                    light: '#FFFFFF'
                },
                errorCorrectionLevel: 'M'
            });
            
            document.getElementById('qrModal').classList.remove('hidden');
            this.showToast('QR code generated successfully!', 'success');
            
        } catch (error) {
            console.error('Failed to generate QR code:', error);
            this.showToast('QR code generation unavailable in this environment', 'warning');
            
            // Show manual sharing option instead
            this.showManualShare();
        }
    }

    showManualShare() {
        const roomUrl = `${window.location.origin}${window.location.pathname}?room=${this.chatRoom}`;
        const modal = document.getElementById('qrModal');
        const qrContainer = modal.querySelector('.qr-container');
        
        qrContainer.innerHTML = `
            <div style="padding: 20px; text-align: center; border: 2px dashed var(--color-border); border-radius: var(--radius-lg);">
                <h4>Share Room Link</h4>
                <p style="word-break: break-all; background: var(--color-background); padding: 10px; border-radius: var(--radius-base); font-family: monospace;">
                    ${roomUrl}
                </p>
                <p style="color: var(--color-text-secondary); font-size: var(--font-size-sm);">
                    Copy and share this link to invite others to this chat room
                </p>
            </div>
        `;
        
        modal.classList.remove('hidden');
    }

    openQRScanner() {
        document.getElementById('scanModal').classList.remove('hidden');
        
        // Check if QR scanner is available
        if (typeof Html5QrcodeScanner !== 'undefined') {
            this.html5QrcodeScanner = new Html5QrcodeScanner(
                "qrReader",
                { 
                    fps: 10, 
                    qrbox: { width: 250, height: 250 },
                    aspectRatio: 1.0
                },
                false
            );
            
            this.html5QrcodeScanner.render(
                (decodedText) => {
                    this.handleQRScan(decodedText);
                },
                (error) => {
                    // Handle scan error silently
                }
            );
        } else {
            // Show manual input option
            this.showManualJoin();
        }
    }

    showManualJoin() {
        const modal = document.getElementById('scanModal');
        const qrReader = modal.querySelector('#qrReader');
        
        qrReader.innerHTML = `
            <div style="padding: 20px; text-align: center;">
                <h4>Join Room Manually</h4>
                <p>Camera scanning not available. Enter room ID or paste room link:</p>
                <input type="text" id="manualRoomInput" class="form-control" placeholder="Enter room ID or paste link" style="margin: 10px 0;">
                <button onclick="app.handleManualJoin()" class="btn btn--primary">Join Room</button>
            </div>
        `;
    }

    handleManualJoin() {
        const input = document.getElementById('manualRoomInput');
        const value = input.value.trim();
        
        if (!value) return;
        
        try {
            // Try to parse as URL first
            if (value.startsWith('http')) {
                const url = new URL(value);
                const room = url.searchParams.get('room');
                if (room) {
                    this.joinRoom(room);
                    this.closeQRScanner();
                    this.showToast(`Joined room: ${room}`, 'success');
                    return;
                }
            }
            
            // Treat as room ID
            this.joinRoom(value);
            this.closeQRScanner();
            this.showToast(`Joined room: ${value}`, 'success');
            
        } catch (error) {
            this.showToast('Invalid room ID or link', 'error');
        }
    }

    handleQRScan(decodedText) {
        try {
            const url = new URL(decodedText);
            const room = url.searchParams.get('room');
            
            if (room) {
                this.joinRoom(room);
                this.closeQRScanner();
                this.showToast(`Joined room: ${room}`, 'success');
            } else {
                this.showToast('Invalid QR code', 'error');
            }
        } catch (error) {
            this.showToast('Invalid QR code format', 'error');
        }
    }

    closeQRScanner() {
        if (this.html5QrcodeScanner) {
            this.html5QrcodeScanner.clear();
            this.html5QrcodeScanner = null;
        }
        this.closeModal('scanModal');
    }

    async copyRoomLink() {
        const roomUrl = `${window.location.origin}${window.location.pathname}?room=${this.chatRoom}`;
        
        try {
            await navigator.clipboard.writeText(roomUrl);
            this.showToast('Room link copied to clipboard!', 'success');
        } catch (error) {
            console.error('Failed to copy link:', error);
            this.showToast('Failed to copy link', 'error');
        }
    }

    joinRoom(roomId) {
        // Clean up current room
        this.setUserOffline();
        this.messagesRef.off();
        this.usersRef.off();
        
        // Join new room
        this.chatRoom = roomId;
        this.messagesRef = this.database.ref(`messages/${this.chatRoom}`);
        this.usersRef = this.database.ref(`users/${this.chatRoom}`);
        
        // Clear current messages
        document.getElementById('messagesScroll').innerHTML = '';
        
        // Setup new listeners
        this.setUserOnline();
        this.setupMessageListener();
        this.setupUserListener();
        this.setupTypingListener();
        
        // Update UI
        document.querySelector('.chat-info h2').textContent = roomId === 'global' ? 'Global Chat' : `Room: ${roomId}`;
        
        // Update URL
        const newUrl = new URL(window.location);
        newUrl.searchParams.set('room', roomId);
        window.history.pushState({}, '', newUrl);
    }

    toggleEmojiPicker() {
        const picker = document.getElementById('emojiPicker');
        picker.classList.toggle('hidden');
        
        if (!picker.classList.contains('hidden')) {
            // Create a simple emoji grid if emoji-picker-element is not available
            if (!picker.querySelector('emoji-picker')) {
                this.createSimpleEmojiPicker(picker);
            }
        }
    }

    createSimpleEmojiPicker(container) {
        const emojis = ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '☺️', '😚', '😙', '🥲', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐', '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻', '👽', '👾', '🤖', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '❤️', '🧡', '💛', '💚', '💙', '💜', '🤎', '🖤', '🤍', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '👍', '👎', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👋', '🤚', '🖐️', '✋', '🖖', '👏', '🙌', '🤲', '🤝', '🙏'];
        
        const emojiGrid = document.createElement('div');
        emojiGrid.style.cssText = `
            display: grid;
            grid-template-columns: repeat(8, 1fr);
            gap: 8px;
            padding: 16px;
            max-height: 200px;
            overflow-y: auto;
            background: var(--color-surface);
            border: 1px solid var(--color-border);
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-lg);
        `;
        
        emojis.forEach(emoji => {
            const emojiBtn = document.createElement('button');
            emojiBtn.textContent = emoji;
            emojiBtn.style.cssText = `
                border: none;
                background: transparent;
                font-size: 20px;
                cursor: pointer;
                padding: 4px;
                border-radius: var(--radius-sm);
                transition: all 0.2s ease;
            `;
            
            emojiBtn.addEventListener('mouseenter', () => {
                emojiBtn.style.background = 'var(--color-secondary)';
            });
            
            emojiBtn.addEventListener('mouseleave', () => {
                emojiBtn.style.background = 'transparent';
            });
            
            emojiBtn.addEventListener('click', () => {
                const input = document.getElementById('messageInput');
                input.value += emoji;
                input.focus();
                container.classList.add('hidden');
                this.updateCharCount();
            });
            
            emojiGrid.appendChild(emojiBtn);
        });
        
        container.innerHTML = '';
        container.appendChild(emojiGrid);
    }

    toggleSearch() {
        const searchBar = document.getElementById('searchBar');
        searchBar.classList.toggle('hidden');
        
        if (!searchBar.classList.contains('hidden')) {
            document.getElementById('searchInput').focus();
        } else {
            this.clearSearchHighlights();
        }
    }

    closeSearch() {
        document.getElementById('searchBar').classList.add('hidden');
        document.getElementById('searchInput').value = '';
        this.clearSearchHighlights();
    }

    searchMessages(query) {
        this.clearSearchHighlights();
        
        if (!query.trim()) return;
        
        const messages = document.querySelectorAll('.message-content');
        let matchCount = 0;
        
        messages.forEach(messageContent => {
            const text = messageContent.textContent.toLowerCase();
            if (text.includes(query.toLowerCase())) {
                messageContent.innerHTML = this.highlightText(messageContent.innerHTML, query);
                matchCount++;
            }
        });
        
        if (matchCount > 0) {
            this.showToast(`Found ${matchCount} matches`, 'info');
        } else {
            this.showToast('No matches found', 'warning');
        }
    }

    highlightText(text, query) {
        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<mark style="background-color: var(--color-warning); color: var(--color-text);">$1</mark>');
    }

    clearSearchHighlights() {
        const marks = document.querySelectorAll('mark');
        marks.forEach(mark => {
            mark.outerHTML = mark.innerHTML;
        });
    }

    replyToMessage(messageId) {
        const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
        if (!messageElement) return;
        
        const senderName = messageElement.querySelector('.message-sender')?.textContent || 'Someone';
        const content = messageElement.querySelector('.message-content').textContent;
        
        this.replyingTo = {
            id: messageId,
            senderName: senderName,
            content: content
        };
        
        document.getElementById('replyToName').textContent = senderName;
        document.getElementById('replyToMessage').textContent = this.truncateText(content, 100);
        document.getElementById('replyPreview').classList.remove('hidden');
        
        document.getElementById('messageInput').focus();
    }

    cancelReply() {
        this.replyingTo = null;
        document.getElementById('replyPreview').classList.add('hidden');
    }

    async addReaction(messageId, emoji) {
        try {
            const messageRef = this.messagesRef.child(messageId);
            const snapshot = await messageRef.once('value');
            const message = snapshot.val();
            
            if (!message) return;
            
            const reactions = message.reactions || {};
            const userReactions = reactions[this.currentUser] || [];
            
            if (userReactions.includes(emoji)) {
                // Remove reaction
                reactions[this.currentUser] = userReactions.filter(r => r !== emoji);
                if (reactions[this.currentUser].length === 0) {
                    delete reactions[this.currentUser];
                }
            } else {
                // Add reaction
                reactions[this.currentUser] = [...userReactions, emoji];
            }
            
            await messageRef.update({ reactions });
        } catch (error) {
            console.error('Failed to add reaction:', error);
            this.showToast('Failed to add reaction', 'error');
        }
    }

    openSettingsModal() {
        document.getElementById('settingsModal').classList.remove('hidden');
        this.loadSettingsUI();
    }

    loadSettingsUI() {
        document.getElementById('darkModeToggle').checked = this.settings.darkMode;
        document.getElementById('soundToggle').checked = this.settings.soundNotifications;
        document.getElementById('pushToggle').checked = this.settings.pushNotifications;
        document.getElementById('readReceiptsToggle').checked = this.settings.readReceipts;
        document.getElementById('typingIndicatorToggle').checked = this.settings.typingIndicator;
        document.getElementById('usernameInput').value = this.getUserName();
    }

    toggleDarkMode(enabled) {
        this.settings.darkMode = enabled;
        document.documentElement.setAttribute('data-color-scheme', enabled ? 'dark' : 'light');
        this.saveSettings();
    }

    updateSetting(key, value) {
        this.settings[key] = value;
        this.saveSettings();
    }

    updateUsername(name) {
        const trimmedName = name.trim();
        if (trimmedName && trimmedName.length <= 20) {
            this.setUserName(trimmedName);
            this.setUserOnline(); // Update online status with new name
        }
    }

    openImageGallery(imageSrc) {
        document.getElementById('galleryImage').src = imageSrc;
        document.getElementById('imageGallery').classList.remove('hidden');
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.add('hidden');
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.add('hidden');
        });
        
        document.getElementById('emojiPicker').classList.add('hidden');
    }

    showMessageContext(event, message) {
        event.preventDefault();
        // Implement context menu for messages
        // (copy, delete, forward, etc.)
    }

    updateCharCount() {
        const input = document.getElementById('messageInput');
        const counter = document.getElementById('charCount');
        counter.textContent = input.value.length;
        
        if (input.value.length > 900) {
            counter.style.color = 'var(--color-error)';
        } else if (input.value.length > 800) {
            counter.style.color = 'var(--color-warning)';
        } else {
            counter.style.color = 'var(--color-text-secondary)';
        }
    }

    updateMessage(message) {
        const messageElement = document.querySelector(`[data-message-id="${message.id}"]`);
        if (messageElement) {
            // Update message content if needed
            // This can be used for edit functionality
        }
    }

    playNotificationSound() {
        if (!this.settings.soundNotifications) return;
        
        try {
            // Create a simple notification sound
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        } catch (error) {
            // Silently fail if audio context is not available
        }
    }

    showPushNotification(message) {
        if (!this.settings.pushNotifications || document.hasFocus()) return;
        
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(`New message from ${message.senderName}`, {
                body: message.content,
                icon: '/icon-192x192.png',
                tag: 'chat-notification'
            });
        }
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideInRight 0.3s ease-out reverse';
            setTimeout(() => {
                if (container.contains(toast)) {
                    container.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    handleWindowBlur() {
        // Handle app losing focus
    }

    getUserName() {
        return localStorage.getItem('chatapp_username') || `User${Math.floor(Math.random() * 1000)}`;
    }

    setUserName(name) {
        localStorage.setItem('chatapp_username', name);
    }

    loadSettings() {
        const savedSettings = localStorage.getItem('chatapp_settings');
        if (savedSettings) {
            this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
        }
        
        // Apply dark mode if enabled
        if (this.settings.darkMode) {
            document.documentElement.setAttribute('data-color-scheme', 'dark');
        }
    }

    saveSettings() {
        localStorage.setItem('chatapp_settings', JSON.stringify(this.settings));
    }
}

// Initialize the application
const app = new ChatApp();

// Global functions for HTML event handlers
window.app = app;
// Smart To-Do App - MVC Architecture with State Management
// Following Riverpod-inspired reactive patterns

// ============================================================================
// MODELS
// ============================================================================

class Task {
    constructor(data = {}) {
        this.id = data.id || this.generateId();
        this.title = data.title || '';
        this.description = data.description || '';
        this.category = data.category || 'Personal';
        this.priority = data.priority || 'Medium';
        this.dueDate = data.dueDate || null;
        this.completed = data.completed || false;
        this.tags = data.tags || [];
        this.subtasks = data.subtasks || [];
        this.createdAt = data.createdAt || new Date().toISOString();
        this.updatedAt = data.updatedAt || new Date().toISOString();
    }

    generateId() {
        return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    update(data) {
        Object.assign(this, data);
        this.updatedAt = new Date().toISOString();
    }

    toggleComplete() {
        this.completed = !this.completed;
        this.updatedAt = new Date().toISOString();
    }

    isOverdue() {
        if (!this.dueDate || this.completed) return false;
        return new Date(this.dueDate) < new Date();
    }

    isDueToday() {
        if (!this.dueDate) return false;
        const today = new Date().toDateString();
        const dueDate = new Date(this.dueDate).toDateString();
        return today === dueDate;
    }
}

class Note {
    constructor(data = {}) {
        this.id = data.id || this.generateId();
        this.title = data.title || '';
        this.content = data.content || '';
        this.color = data.color || '#FFE066';
        this.tags = data.tags || [];
        this.createdAt = data.createdAt || new Date().toISOString();
        this.updatedAt = data.updatedAt || new Date().toISOString();
    }

    generateId() {
        return 'note_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    update(data) {
        Object.assign(this, data);
        this.updatedAt = new Date().toISOString();
    }
}

class CalendarEvent {
    constructor(data = {}) {
        this.id = data.id || this.generateId();
        this.title = data.title || '';
        this.description = data.description || '';
        this.start = data.start || new Date().toISOString();
        this.end = data.end || new Date().toISOString();
        this.type = 'calendar';
    }

    generateId() {
        return 'event_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
}

class User {
    constructor(data = {}) {
        this.id = data.id || null;
        this.name = data.name || '';
        this.email = data.email || '';
        this.avatar = data.avatar || '';
        this.isSignedIn = data.isSignedIn || false;
    }
}

// ============================================================================
// STATE MANAGEMENT (Riverpod-inspired)
// ============================================================================

class StateNotifier {
    constructor(initialState) {
        this._state = initialState;
        this._listeners = new Set();
    }

    get state() {
        return this._state;
    }

    setState(newState) {
        this._state = newState;
        this._notifyListeners();
    }

    addListener(listener) {
        this._listeners.add(listener);
        return () => this._listeners.delete(listener);
    }

    _notifyListeners() {
        this._listeners.forEach(listener => listener(this._state));
    }
}

class TasksNotifier extends StateNotifier {
    constructor() {
        super([]);
        this.loadSampleData();
    }

    addTask(taskData) {
        const task = new Task(taskData);
        const newState = [...this.state, task];
        this.setState(newState);
        return task;
    }

    updateTask(taskId, updates) {
        const newState = this.state.map(task => 
            task.id === taskId ? { ...task, ...updates, updatedAt: new Date().toISOString() } : task
        );
        this.setState(newState);
    }

    deleteTask(taskId) {
        const newState = this.state.filter(task => task.id !== taskId);
        this.setState(newState);
    }

    toggleTaskComplete(taskId) {
        const newState = this.state.map(task => 
            task.id === taskId ? { ...task, completed: !task.completed, updatedAt: new Date().toISOString() } : task
        );
        this.setState(newState);
    }

    toggleSubtaskComplete(taskId, subtaskId) {
        const newState = this.state.map(task => {
            if (task.id === taskId) {
                const updatedSubtasks = task.subtasks.map(subtask =>
                    subtask.id === subtaskId ? { ...subtask, completed: !subtask.completed } : subtask
                );
                return { ...task, subtasks: updatedSubtasks, updatedAt: new Date().toISOString() };
            }
            return task;
        });
        this.setState(newState);
    }

    getFilteredTasks(filter, searchTerm = '', category = '', priority = '') {
        let filteredTasks = [...this.state];

        // Apply search filter
        if (searchTerm) {
            filteredTasks = filteredTasks.filter(task =>
                task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                task.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                task.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        // Apply category filter
        if (category) {
            filteredTasks = filteredTasks.filter(task => task.category === category);
        }

        // Apply priority filter
        if (priority) {
            filteredTasks = filteredTasks.filter(task => task.priority === priority);
        }

        // Apply view filter
        switch (filter) {
            case 'today':
                filteredTasks = filteredTasks.filter(task => task.isDueToday() && !task.completed);
                break;
            case 'upcoming':
                filteredTasks = filteredTasks.filter(task => !task.completed && task.dueDate && !task.isDueToday());
                break;
            case 'completed':
                filteredTasks = filteredTasks.filter(task => task.completed);
                break;
            case 'overdue':
                filteredTasks = filteredTasks.filter(task => task.isOverdue());
                break;
            default:
                // 'all' - no additional filtering
                break;
        }

        return filteredTasks;
    }

    loadSampleData() {
        const sampleTasks = [
            {
                id: "1",
                title: "Complete project proposal",
                description: "Finalize the Q4 project proposal and submit to management",
                category: "Work",
                priority: "High",
                dueDate: "2025-08-15T17:00",
                completed: false,
                tags: ["important", "deadline"],
                subtasks: [
                    {id: "1a", title: "Research market trends", completed: true},
                    {id: "1b", title: "Create budget estimates", completed: false},
                    {id: "1c", title: "Review with team", completed: false}
                ]
            },
            {
                id: "2",
                title: "Buy groceries",
                description: "Weekly shopping for fruits, vegetables, and pantry items",
                category: "Personal",
                priority: "Medium",
                dueDate: "2025-08-12T18:00",
                completed: false,
                tags: ["shopping", "weekly"],
                subtasks: []
            },
            {
                id: "3",
                title: "Schedule dentist appointment",
                description: "Call Dr. Smith's office for routine checkup",
                category: "Health",
                priority: "Low",
                dueDate: "2025-08-20T10:00",
                completed: true,
                tags: ["health", "routine"],
                subtasks: []
            }
        ];

        const tasks = sampleTasks.map(taskData => new Task(taskData));
        this.setState(tasks);
    }
}

class NotesNotifier extends StateNotifier {
    constructor() {
        super([]);
        this.loadSampleData();
    }

    addNote(noteData) {
        const note = new Note(noteData);
        const newState = [...this.state, note];
        this.setState(newState);
        return note;
    }

    updateNote(noteId, updates) {
        const newState = this.state.map(note => 
            note.id === noteId ? { ...note, ...updates, updatedAt: new Date().toISOString() } : note
        );
        this.setState(newState);
    }

    deleteNote(noteId) {
        const newState = this.state.filter(note => note.id !== noteId);
        this.setState(newState);
    }

    loadSampleData() {
        const sampleNotes = [
            {
                id: "note1",
                title: "Project Ideas",
                content: "Brainstorming session results:\n- Mobile app redesign\n- Customer feedback system\n- Process automation",
                color: "#FFE066",
                tags: ["brainstorming", "work"]
            },
            {
                id: "note2",
                title: "Weekend Plans",
                content: "- Visit art museum\n- Try new restaurant\n- Call parents",
                color: "#FF7A7A",
                tags: ["personal", "weekend"]
            }
        ];

        const notes = sampleNotes.map(noteData => new Note(noteData));
        this.setState(notes);
    }
}

class CalendarNotifier extends StateNotifier {
    constructor() {
        super([]);
        this.loadSampleData();
    }

    syncCalendarEvents() {
        const sampleEvents = [
            {
                id: "cal1",
                title: "Team Meeting",
                description: "Weekly team sync meeting",
                start: "2025-08-12T10:00:00",
                end: "2025-08-12T11:00:00"
            },
            {
                id: "cal2",
                title: "Lunch with Client",
                description: "Business lunch at downtown restaurant",
                start: "2025-08-13T12:30:00",
                end: "2025-08-13T14:00:00"
            },
            {
                id: "cal3",
                title: "Project Review",
                description: "Monthly project status review",
                start: "2025-08-14T14:00:00",
                end: "2025-08-14T15:30:00"
            }
        ];

        const events = sampleEvents.map(eventData => new CalendarEvent(eventData));
        this.setState(events);
        return events;
    }

    loadSampleData() {
        this.syncCalendarEvents();
    }
}

class UserNotifier extends StateNotifier {
    constructor() {
        super(new User());
    }

    signIn(userData) {
        const user = new User({
            ...userData,
            isSignedIn: true
        });
        this.setState(user);
    }

    signOut() {
        this.setState(new User());
    }
}

class AppNotifier extends StateNotifier {
    constructor() {
        super({
            theme: 'light',
            currentFilter: 'all',
            currentTab: 'tasks',
            sidebarOpen: false,
            searchTerm: '',
            categoryFilter: '',
            priorityFilter: ''
        });
    }

    setTheme(theme) {
        this.setState({ ...this.state, theme });
        this.applyTheme(theme);
    }

    setFilter(filter) {
        this.setState({ ...this.state, currentFilter: filter });
    }

    setTab(tab) {
        this.setState({ ...this.state, currentTab: tab });
    }

    toggleSidebar() {
        this.setState({ ...this.state, sidebarOpen: !this.state.sidebarOpen });
    }

    setSearch(searchTerm, categoryFilter = '', priorityFilter = '') {
        this.setState({
            ...this.state,
            searchTerm,
            categoryFilter,
            priorityFilter
        });
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-color-scheme', theme);
    }
}

// ============================================================================
// CONTROLLERS
// ============================================================================

class GoogleAuthController {
    constructor() {
        this.isInitialized = false;
    }

    async initialize() {
        try {
            console.log('Google Auth initialized (simulated)');
            this.isInitialized = true;
        } catch (error) {
            console.error('Failed to initialize Google Auth:', error);
        }
    }

    async signIn() {
        try {
            const mockUserData = {
                id: 'mock_user_123',
                name: 'John Doe',
                email: 'john.doe@example.com',
                avatar: 'https://via.placeholder.com/32x32/1FB8CD/FFFFFF?text=JD'
            };

            userNotifier.signIn(mockUserData);
            toastController.showToast('Successfully signed in!', 'success');
            viewController.updateAuthUI(true, mockUserData);
            
        } catch (error) {
            console.error('Sign-in failed:', error);
            toastController.showToast('Sign-in failed. Please try again.', 'error');
        }
    }

    async signOut() {
        try {
            userNotifier.signOut();
            toastController.showToast('Successfully signed out!', 'success');
            viewController.updateAuthUI(false);
        } catch (error) {
            console.error('Sign-out failed:', error);
            toastController.showToast('Sign-out failed. Please try again.', 'error');
        }
    }
}

class ModalController {
    constructor() {
        this.currentEditingTask = null;
        this.currentEditingNote = null;
    }

    openTaskModal(task = null) {
        this.currentEditingTask = task;
        const modal = document.getElementById('taskModal');
        const title = document.getElementById('taskModalTitle');
        const form = document.getElementById('taskForm');
        
        title.textContent = task ? 'Edit Task' : 'Add Task';
        
        if (task) {
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDescription').value = task.description;
            document.getElementById('taskCategory').value = task.category;
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskDueDate').value = task.dueDate ? task.dueDate.slice(0, 16) : '';
            document.getElementById('taskTags').value = task.tags.join(', ');
            
            this.renderSubtasks(task.subtasks);
        } else {
            form.reset();
            this.clearSubtasks();
        }
        
        modal.classList.remove('hidden');
    }

    closeTaskModal() {
        const modal = document.getElementById('taskModal');
        modal.classList.add('hidden');
        this.currentEditingTask = null;
        this.clearSubtasks();
    }

    openNoteModal(note = null) {
        this.currentEditingNote = note;
        const modal = document.getElementById('noteModal');
        const title = document.getElementById('noteModalTitle');
        const form = document.getElementById('noteForm');
        
        title.textContent = note ? 'Edit Note' : 'Add Note';
        
        if (note) {
            document.getElementById('noteTitle').value = note.title;
            document.getElementById('noteContent').value = note.content;
            document.getElementById('noteColor').value = note.color;
            document.getElementById('noteTags').value = note.tags.join(', ');
        } else {
            form.reset();
            document.getElementById('noteColor').value = '#FFE066';
        }
        
        modal.classList.remove('hidden');
    }

    closeNoteModal() {
        const modal = document.getElementById('noteModal');
        modal.classList.add('hidden');
        this.currentEditingNote = null;
    }

    renderSubtasks(subtasks) {
        const container = document.getElementById('subtasksContainer');
        container.innerHTML = '';
        
        subtasks.forEach(subtask => {
            this.addSubtaskInput(subtask.title, subtask.id);
        });
    }

    addSubtaskInput(title = '', id = null) {
        const container = document.getElementById('subtasksContainer');
        const row = document.createElement('div');
        row.className = 'subtask-input-row';
        row.innerHTML = `
            <input type="text" class="subtask-input" placeholder="Subtask title" value="${title}" data-subtask-id="${id || ''}">
            <button type="button" class="btn-icon remove-subtask-btn">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        row.querySelector('.remove-subtask-btn').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            row.remove();
        });
        
        container.appendChild(row);
    }

    clearSubtasks() {
        const container = document.getElementById('subtasksContainer');
        if (container) {
            container.innerHTML = '';
        }
    }

    handleTaskSubmit(event) {
        event.preventDefault();
        
        const formData = {
            title: document.getElementById('taskTitle').value.trim(),
            description: document.getElementById('taskDescription').value.trim(),
            category: document.getElementById('taskCategory').value,
            priority: document.getElementById('taskPriority').value,
            dueDate: document.getElementById('taskDueDate').value || null,
            tags: document.getElementById('taskTags').value.split(',').map(tag => tag.trim()).filter(tag => tag)
        };
        
        // Collect subtasks
        const subtaskInputs = document.querySelectorAll('.subtask-input');
        const subtasks = Array.from(subtaskInputs)
            .map(input => ({
                id: input.dataset.subtaskId || 'sub_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                title: input.value.trim(),
                completed: false
            }))
            .filter(subtask => subtask.title);
        
        formData.subtasks = subtasks;
        
        if (!formData.title) {
            toastController.showToast('Please enter a task title', 'error');
            return;
        }
        
        try {
            if (this.currentEditingTask) {
                tasksNotifier.updateTask(this.currentEditingTask.id, formData);
                toastController.showToast('Task updated successfully!', 'success');
            } else {
                tasksNotifier.addTask(formData);
                toastController.showToast('Task added successfully!', 'success');
            }
            
            this.closeTaskModal();
            viewController.renderTasks();
            viewController.updateTaskCounts();
        } catch (error) {
            console.error('Error saving task:', error);
            toastController.showToast('Failed to save task. Please try again.', 'error');
        }
    }

    handleNoteSubmit(event) {
        event.preventDefault();
        
        const formData = {
            title: document.getElementById('noteTitle').value.trim(),
            content: document.getElementById('noteContent').value.trim(),
            color: document.getElementById('noteColor').value,
            tags: document.getElementById('noteTags').value.split(',').map(tag => tag.trim()).filter(tag => tag)
        };
        
        if (!formData.title) {
            toastController.showToast('Please enter a note title', 'error');
            return;
        }
        
        try {
            if (this.currentEditingNote) {
                notesNotifier.updateNote(this.currentEditingNote.id, formData);
                toastController.showToast('Note updated successfully!', 'success');
            } else {
                notesNotifier.addNote(formData);
                toastController.showToast('Note added successfully!', 'success');
            }
            
            this.closeNoteModal();
            viewController.renderNotes();
        } catch (error) {
            console.error('Error saving note:', error);
            toastController.showToast('Failed to save note. Please try again.', 'error');
        }
    }
}

class ToastController {
    constructor() {
        this.toasts = new Set();
    }

    showToast(message, type = 'info', duration = 4000) {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        const toastId = Date.now().toString();
        
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="toast__icon fas ${this.getToastIcon(type)}"></i>
            <span class="toast__message">${message}</span>
            <button class="toast__close">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        toast.querySelector('.toast__close').addEventListener('click', () => {
            this.removeToast(toast, toastId);
        });
        
        container.appendChild(toast);
        this.toasts.add(toastId);
        
        setTimeout(() => {
            this.removeToast(toast, toastId);
        }, duration);
    }

    removeToast(toastElement, toastId) {
        if (this.toasts.has(toastId)) {
            toastElement.style.animation = 'slideInRight 0.3s ease reverse';
            setTimeout(() => {
                if (toastElement.parentNode) {
                    toastElement.parentNode.removeChild(toastElement);
                }
                this.toasts.delete(toastId);
            }, 300);
        }
    }

    getToastIcon(type) {
        switch (type) {
            case 'success': return 'fa-check-circle';
            case 'error': return 'fa-exclamation-circle';
            case 'warning': return 'fa-exclamation-triangle';
            default: return 'fa-info-circle';
        }
    }
}

// ============================================================================
// VIEWS
// ============================================================================

class ViewController {
    constructor() {
        this.categories = [
            {name: "Work", color: "#3B82F6", icon: "💼"},
            {name: "Personal", color: "#10B981", icon: "🏠"},
            {name: "Health", color: "#F59E0B", icon: "⚕️"},
            {name: "Shopping", color: "#8B5CF6", icon: "🛒"},
            {name: "Learning", color: "#EF4444", icon: "📚"}
        ];
    }

    init() {
        this.setupEventListeners();
        this.populateCategories();
        this.renderTasks();
        this.renderNotes();
        this.renderCalendarEvents();
        this.updateTaskCounts();
        
        // Set initial theme
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        appNotifier.setTheme(prefersDark ? 'dark' : 'light');
        this.updateThemeIcon(prefersDark ? 'dark' : 'light');
    }

    setupEventListeners() {
        // Header controls - prevent event propagation issues
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                appNotifier.toggleSidebar();
                document.getElementById('sidebar').classList.toggle('open');
            });
        }

        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const currentTheme = appNotifier.state.theme;
                const newTheme = currentTheme === 'light' ? 'dark' : 'light';
                appNotifier.setTheme(newTheme);
                this.updateThemeIcon(newTheme);
            });
        }

        // Auth buttons
        const signOutBtn = document.getElementById('signOutBtn');
        if (signOutBtn) {
            signOutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                googleAuthController.signOut();
            });
        }

        // Quick actions - prevent form from disappearing
        const addTaskBtn = document.getElementById('addTaskBtn');
        if (addTaskBtn) {
            addTaskBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                modalController.openTaskModal();
            });
        }

        const addNoteBtn = document.getElementById('addNoteBtn');
        if (addNoteBtn) {
            addNoteBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                modalController.openNoteModal();
            });
        }

        // Search and filters
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.handleSearch();
            });
        }

        const priorityFilter = document.getElementById('priorityFilter');
        if (priorityFilter) {
            priorityFilter.addEventListener('change', (e) => {
                this.handleSearch();
            });
        }

        const categoryFilterSelect = document.getElementById('categoryFilter');
        if (categoryFilterSelect) {
            categoryFilterSelect.addEventListener('change', (e) => {
                this.handleSearch();
            });
        }

        // Navigation - fix click handlers
        document.querySelectorAll('.sidebar-nav__item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const filter = item.dataset.filter;
                this.setActiveFilter(filter);
                appNotifier.setFilter(filter);
                this.renderTasks();
                this.updateTaskCounts();
            });
        });

        // Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const tab = btn.dataset.tab;
                this.setActiveTab(tab);
                appNotifier.setTab(tab);
            });
        });

        // Modal controls
        this.setupModalEventListeners();

        // Calendar sync
        const syncCalendarBtn = document.getElementById('syncCalendarBtn');
        if (syncCalendarBtn) {
            syncCalendarBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.syncCalendar();
            });
        }

        // Close modals on backdrop click only
        const taskModalBackdrop = document.getElementById('taskModalBackdrop');
        if (taskModalBackdrop) {
            taskModalBackdrop.addEventListener('click', (e) => {
                if (e.target === taskModalBackdrop) {
                    modalController.closeTaskModal();
                }
            });
        }

        const noteModalBackdrop = document.getElementById('noteModalBackdrop');
        if (noteModalBackdrop) {
            noteModalBackdrop.addEventListener('click', (e) => {
                if (e.target === noteModalBackdrop) {
                    modalController.closeNoteModal();
                }
            });
        }

        // Close sidebar on outside click (mobile)
        document.addEventListener('click', (e) => {
            const sidebar = document.getElementById('sidebar');
            const toggle = document.getElementById('sidebarToggle');
            
            if (window.innerWidth <= 768 && 
                sidebar.classList.contains('open') && 
                !sidebar.contains(e.target) && 
                !toggle.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        });

        // Setup Google Sign-in
        this.setupGoogleSignIn();
    }

    setupGoogleSignIn() {
        // Simulate Google Sign-in button click since we can't use real Google API in sandbox
        const authSection = document.getElementById('authSection');
        if (authSection) {
            const signInBtn = document.createElement('button');
            signInBtn.className = 'btn btn--primary';
            signInBtn.innerHTML = '<i class="fab fa-google"></i> Sign in with Google';
            signInBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                googleAuthController.signIn();
            });
            
            // Replace the Google sign-in div with our button
            authSection.innerHTML = '';
            authSection.appendChild(signInBtn);
        }
    }

    setupModalEventListeners() {
        // Task modal
        const taskModalClose = document.getElementById('taskModalClose');
        if (taskModalClose) {
            taskModalClose.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                modalController.closeTaskModal();
            });
        }

        const taskModalCancel = document.getElementById('taskModalCancel');
        if (taskModalCancel) {
            taskModalCancel.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                modalController.closeTaskModal();
            });
        }

        const taskForm = document.getElementById('taskForm');
        if (taskForm) {
            taskForm.addEventListener('submit', (e) => {
                modalController.handleTaskSubmit(e);
            });
        }

        const addSubtaskBtn = document.getElementById('addSubtaskBtn');
        if (addSubtaskBtn) {
            addSubtaskBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                modalController.addSubtaskInput();
            });
        }

        // Note modal
        const noteModalClose = document.getElementById('noteModalClose');
        if (noteModalClose) {
            noteModalClose.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                modalController.closeNoteModal();
            });
        }

        const noteModalCancel = document.getElementById('noteModalCancel');
        if (noteModalCancel) {
            noteModalCancel.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                modalController.closeNoteModal();
            });
        }

        const noteForm = document.getElementById('noteForm');
        if (noteForm) {
            noteForm.addEventListener('submit', (e) => {
                modalController.handleNoteSubmit(e);
            });
        }
    }

    populateCategories() {
        const categoriesList = document.getElementById('categoriesList');
        const taskCategorySelect = document.getElementById('taskCategory');
        const categoryFilter = document.getElementById('categoryFilter');

        if (!categoriesList || !taskCategorySelect || !categoryFilter) return;

        // Clear existing options
        taskCategorySelect.innerHTML = '';
        categoryFilter.innerHTML = '<option value="">All Categories</option>';
        categoriesList.innerHTML = '';

        this.categories.forEach(category => {
            // Sidebar categories
            const categoryElement = document.createElement('div');
            categoryElement.className = 'category-item';
            categoryElement.innerHTML = `
                <span class="category-icon">${category.icon}</span>
                <span class="category-name">${category.name}</span>
                <span class="category-count">0</span>
            `;
            categoryElement.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                appNotifier.setSearch('', category.name, '');
                this.renderTasks();
            });
            categoriesList.appendChild(categoryElement);

            // Task form select
            const option = document.createElement('option');
            option.value = category.name;
            option.textContent = category.name;
            taskCategorySelect.appendChild(option);

            // Filter select
            const filterOption = document.createElement('option');
            filterOption.value = category.name;
            filterOption.textContent = category.name;
            categoryFilter.appendChild(filterOption);
        });
    }

    handleSearch() {
        const searchInput = document.getElementById('searchInput');
        const categoryFilter = document.getElementById('categoryFilter');
        const priorityFilter = document.getElementById('priorityFilter');
        
        const searchTerm = searchInput ? searchInput.value : '';
        const categoryFilterValue = categoryFilter ? categoryFilter.value : '';
        const priorityFilterValue = priorityFilter ? priorityFilter.value : '';
        
        appNotifier.setSearch(searchTerm, categoryFilterValue, priorityFilterValue);
        this.renderTasks();
    }

    setActiveFilter(filter) {
        document.querySelectorAll('.sidebar-nav__item').forEach(item => {
            item.classList.remove('active');
        });
        const activeItem = document.querySelector(`[data-filter="${filter}"]`);
        if (activeItem) {
            activeItem.classList.add('active');
        }
        
        // Update tasks title
        const titles = {
            all: 'All Tasks',
            today: 'Today',
            upcoming: 'Upcoming',
            completed: 'Completed'
        };
        const tasksTitle = document.getElementById('tasksTitle');
        if (tasksTitle) {
            tasksTitle.textContent = titles[filter] || 'All Tasks';
        }
    }

    setActiveTab(tab) {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const activeBtn = document.querySelector(`[data-tab="${tab}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }

        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        const activeContent = document.getElementById(`${tab}Tab`);
        if (activeContent) {
            activeContent.classList.add('active');
        }
    }

    updateThemeIcon(theme) {
        const icon = document.querySelector('#themeToggle i');
        if (icon) {
            icon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
        }
    }

    renderTasks() {
        const container = document.getElementById('tasksContainer');
        if (!container) return;

        const { currentFilter, searchTerm, categoryFilter, priorityFilter } = appNotifier.state;
        const tasks = tasksNotifier.getFilteredTasks(currentFilter, searchTerm, categoryFilter, priorityFilter);
        
        if (tasks.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 40px;">
                    <i class="fas fa-tasks" style="font-size: 48px; color: var(--color-text-secondary); margin-bottom: 16px;"></i>
                    <p style="color: var(--color-text-secondary);">No tasks found</p>
                </div>
            `;
            return;
        }

        container.innerHTML = tasks.map(task => this.createTaskHTML(task)).join('');
        this.bindTaskEventListeners();
    }

    bindTaskEventListeners() {
        const container = document.getElementById('tasksContainer');
        if (!container) return;

        container.querySelectorAll('.task-card').forEach(card => {
            const taskId = card.dataset.taskId;
            const task = tasksNotifier.state.find(t => t.id === taskId);
            if (!task) return;

            const checkbox = card.querySelector('.task-checkbox');
            if (checkbox) {
                checkbox.addEventListener('click', (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    tasksNotifier.toggleTaskComplete(taskId);
                    this.renderTasks();
                    this.updateTaskCounts();
                });
            }

            card.addEventListener('click', (e) => {
                if (e.target.closest('.task-checkbox') || e.target.closest('.subtask-checkbox')) {
                    return;
                }
                modalController.openTaskModal(task);
            });

            // Subtask checkboxes
            card.querySelectorAll('.subtask-checkbox').forEach(subtaskCheckbox => {
                subtaskCheckbox.addEventListener('click', (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    const subtaskId = subtaskCheckbox.dataset.subtaskId;
                    tasksNotifier.toggleSubtaskComplete(taskId, subtaskId);
                    this.renderTasks();
                });
            });
        });
    }

    createTaskHTML(task) {
        const dueDate = task.dueDate ? new Date(task.dueDate) : null;
        const isOverdue = task.isOverdue();
        
        return `
            <div class="task-card ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
                <div class="task-card__header">
                    <div class="task-checkbox ${task.completed ? 'checked' : ''}">
                        ${task.completed ? '<i class="fas fa-check"></i>' : ''}
                    </div>
                    <div class="task-card__content">
                        <h3 class="task-title">${task.title}</h3>
                        ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
                        
                        <div class="task-card__meta">
                            <div class="task-category" style="background-color: ${this.getCategoryColor(task.category)}20; color: ${this.getCategoryColor(task.category)}">
                                <span>${this.getCategoryIcon(task.category)}</span>
                                ${task.category}
                            </div>
                            
                            <div class="task-priority priority-${task.priority.toLowerCase()}">
                                ${task.priority}
                            </div>
                            
                            ${dueDate ? `
                                <div class="task-due-date ${isOverdue ? 'overdue' : ''}">
                                    <i class="fas fa-calendar"></i>
                                    ${this.formatDate(dueDate)}
                                </div>
                            ` : ''}
                        </div>
                        
                        ${task.tags.length > 0 ? `
                            <div class="task-tags">
                                ${task.tags.map(tag => `<span class="task-tag">${tag}</span>`).join('')}
                            </div>
                        ` : ''}
                        
                        ${task.subtasks.length > 0 ? `
                            <div class="subtasks-list">
                                ${task.subtasks.map(subtask => `
                                    <div class="subtask-item ${subtask.completed ? 'completed' : ''}">
                                        <div class="subtask-checkbox ${subtask.completed ? 'checked' : ''}" data-subtask-id="${subtask.id}">
                                            ${subtask.completed ? '<i class="fas fa-check"></i>' : ''}
                                        </div>
                                        <span class="subtask-title">${subtask.title}</span>
                                    </div>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    renderNotes() {
        const container = document.getElementById('notesContainer');
        if (!container) return;

        const notes = notesNotifier.state;
        
        if (notes.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 40px;">
                    <i class="fas fa-sticky-note" style="font-size: 48px; color: var(--color-text-secondary); margin-bottom: 16px;"></i>
                    <p style="color: var(--color-text-secondary);">No notes found</p>
                </div>
            `;
            return;
        }

        container.innerHTML = notes.map(note => `
            <div class="note-card" data-note-id="${note.id}" style="background-color: ${note.color}">
                <h3 class="note-title">${note.title}</h3>
                <p class="note-content">${note.content}</p>
                ${note.tags.length > 0 ? `
                    <div class="note-tags">
                        ${note.tags.map(tag => `<span class="note-tag">${tag}</span>`).join('')}
                    </div>
                ` : ''}
            </div>
        `).join('');
        
        // Add event listeners
        container.querySelectorAll('.note-card').forEach(card => {
            const noteId = card.dataset.noteId;
            const note = notesNotifier.state.find(n => n.id === noteId);
            
            if (note) {
                card.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    modalController.openNoteModal(note);
                });
            }
        });
    }

    renderCalendarEvents() {
        const container = document.getElementById('calendarContainer');
        const sidebarEvents = document.getElementById('calendarEvents');
        
        if (!container || !sidebarEvents) return;

        const events = calendarNotifier.state;
        
        if (events.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 40px;">
                    <i class="fas fa-calendar" style="font-size: 48px; color: var(--color-text-secondary); margin-bottom: 16px;"></i>
                    <p style="color: var(--color-text-secondary);">No calendar events found</p>
                    <button class="btn btn--primary" onclick="viewController.syncCalendar()">Sync Calendar</button>
                </div>
            `;
            sidebarEvents.innerHTML = '<p style="color: var(--color-text-secondary); font-size: 12px;">No upcoming events</p>';
            return;
        }

        // Main calendar view
        container.innerHTML = events.map(event => `
            <div class="calendar-event">
                <h3 class="calendar-event__title">${event.title}</h3>
                <p class="calendar-event__time">${this.formatEventTime(event.start, event.end)}</p>
                ${event.description ? `<p>${event.description}</p>` : ''}
            </div>
        `).join('');

        // Sidebar upcoming events (next 3)
        const upcomingEvents = events.slice(0, 3);
        sidebarEvents.innerHTML = upcomingEvents.map(event => `
            <div class="calendar-event">
                <h4 class="calendar-event__title">${event.title}</h4>
                <p class="calendar-event__time">${this.formatEventTime(event.start, event.end)}</p>
            </div>
        `).join('');
    }

    updateTaskCounts() {
        const tasks = tasksNotifier.state;
        
        const allTasksCount = document.getElementById('allTasksCount');
        const todayTasksCount = document.getElementById('todayTasksCount');
        const upcomingTasksCount = document.getElementById('upcomingTasksCount');
        const completedTasksCount = document.getElementById('completedTasksCount');

        if (allTasksCount) allTasksCount.textContent = tasks.length;
        if (todayTasksCount) todayTasksCount.textContent = tasks.filter(t => t.isDueToday() && !t.completed).length;
        if (upcomingTasksCount) upcomingTasksCount.textContent = tasks.filter(t => !t.completed && t.dueDate && !t.isDueToday()).length;
        if (completedTasksCount) completedTasksCount.textContent = tasks.filter(t => t.completed).length;
    }

    updateAuthUI(isSignedIn, userData = null) {
        const authSection = document.getElementById('authSection');
        const userProfile = document.getElementById('userProfile');
        
        if (!authSection || !userProfile) return;

        if (isSignedIn && userData) {
            authSection.classList.add('hidden');
            userProfile.classList.remove('hidden');
            
            const userAvatar = document.getElementById('userAvatar');
            const userName = document.getElementById('userName');
            
            if (userAvatar) userAvatar.src = userData.avatar;
            if (userName) userName.textContent = userData.name;
        } else {
            authSection.classList.remove('hidden');
            userProfile.classList.add('hidden');
        }
    }

    syncCalendar() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.classList.remove('hidden');
        }
        
        setTimeout(() => {
            calendarNotifier.syncCalendarEvents();
            this.renderCalendarEvents();
            if (loadingOverlay) {
                loadingOverlay.classList.add('hidden');
            }
            toastController.showToast('Calendar synced successfully!', 'success');
        }, 1500);
    }

    getCategoryColor(categoryName) {
        const category = this.categories.find(c => c.name === categoryName);
        return category ? category.color : '#6B7280';
    }

    getCategoryIcon(categoryName) {
        const category = this.categories.find(c => c.name === categoryName);
        return category ? category.icon : '📋';
    }

    formatDate(date) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const taskDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        
        if (taskDate.getTime() === today.getTime()) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } else if (taskDate < today) {
            return 'Overdue';
        } else {
            return date.toLocaleDateString();
        }
    }

    formatEventTime(start, end) {
        const startDate = new Date(start);
        const endDate = new Date(end);
        
        return `${startDate.toLocaleString()} - ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
}

// ============================================================================
// GLOBAL INSTANCES & INITIALIZATION
// ============================================================================

// Create global instances
const tasksNotifier = new TasksNotifier();
const notesNotifier = new NotesNotifier();
const calendarNotifier = new CalendarNotifier();
const userNotifier = new UserNotifier();
const appNotifier = new AppNotifier();

const googleAuthController = new GoogleAuthController();
const modalController = new ModalController();
const toastController = new ToastController();
const viewController = new ViewController();

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize Google Auth
    googleAuthController.initialize();
    
    // Initialize view controller
    viewController.init();
    
    // Show welcome message
    setTimeout(() => {
        toastController.showToast('Welcome to Smart To-Do! Sign in to sync your data.', 'info');
    }, 1000);
});

// Handle window resize for responsive behavior
window.addEventListener('resize', function() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar && window.innerWidth > 768) {
        sidebar.classList.remove('open');
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + N: New Task
    if ((e.ctrlKey || e.metaKey) && e.key === 'n' && !e.target.matches('input, textarea')) {
        e.preventDefault();
        modalController.openTaskModal();
    }
    
    // Escape: Close modals
    if (e.key === 'Escape') {
        const taskModal = document.getElementById('taskModal');
        const noteModal = document.getElementById('noteModal');
        
        if (taskModal && !taskModal.classList.contains('hidden')) {
            modalController.closeTaskModal();
        } else if (noteModal && !noteModal.classList.contains('hidden')) {
            modalController.closeNoteModal();
        }
    }
});

// Export for potential use in other modules
window.SmartTodoApp = {
    tasksNotifier,
    notesNotifier,
    calendarNotifier,
    userNotifier,
    appNotifier,
    googleAuthController,
    modalController,
    toastController,
    viewController
};
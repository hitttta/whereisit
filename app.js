class MemoryApp {
    constructor() {
        console.log("MemoryApp initializing (Compat)...");
        this.auth = window.auth;
        this.db = window.db;
        this.user = null;
        this.data = { locations: [] };
        this.currentSearch = '';
        this.isRegisterMode = false;
        
        this.init();
    }

    async init() {
        this.cacheDOM();
        this.bindEvents();
        
        // Listen to Auth State
        this.auth.onAuthStateChanged((user) => {
            if (user) {
                this.user = user;
                this.authOverlay.classList.remove('active');
                this.mainApp.classList.remove('hidden');
                this.loadUserData();
            } else {
                this.user = null;
                this.authOverlay.classList.add('active');
                this.mainApp.classList.add('hidden');
                this.data = { locations: [] };
                this.render();
            }
        });
    }

    cacheDOM() {
        // Auth DOM
        this.authOverlay = document.getElementById('auth-overlay');
        this.authForm = document.getElementById('auth-form');
        this.authEmail = document.getElementById('auth-email');
        this.authPassword = document.getElementById('auth-password');
        this.authSubmitBtn = document.getElementById('auth-submit-btn');
        this.authToggleBtn = document.getElementById('auth-toggle-btn');
        this.authToggleText = document.getElementById('auth-toggle-text');
        this.authSubtitle = document.getElementById('auth-subtitle');
        
        // App DOM
        this.mainApp = document.getElementById('main-app');
        this.logoutBtn = document.getElementById('logout-btn');
        this.searchInput = document.getElementById('search-input');
        this.voiceBtn = document.getElementById('voice-search-btn');
        this.locationsDisplay = document.getElementById('locations-display');
        this.addFab = document.getElementById('add-fab');
        this.speedDialContainer = document.querySelector('.speed-dial-container');
        this.addLocationBtn = document.getElementById('add-location-btn');
        this.addItemBtn = document.getElementById('add-item-btn');
        this.modalOverlay = document.getElementById('modal-overlay');
        this.cancelBtn = document.getElementById('cancel-btn');
        this.form = document.getElementById('entry-form');
        this.entryType = document.getElementById('entry-type');
        this.parentGroup = document.getElementById('parent-location-group');
        this.parentSelect = document.getElementById('parent-location');
        this.modalTitle = document.getElementById('modal-title');
        this.expandAllBtn = document.getElementById('expand-all-btn');
        this.collapseAllBtn = document.getElementById('collapse-all-btn');
        this.modalVoiceBtn = document.getElementById('modal-voice-btn');
        this.entryNameInput = document.getElementById('entry-name');
        this.photoInput = document.getElementById('entry-photo');
        this.photoPreview = document.getElementById('photo-preview');
        this.lightboxOverlay = document.getElementById('lightbox-overlay');
        this.enlargedPhoto = document.getElementById('enlarged-photo');
        this.closeLightboxBtn = document.getElementById('close-lightbox');

        // Item Details Modal
        this.detailsOverlay = document.getElementById('item-details-overlay');
        this.detailsName = document.getElementById('details-item-name');
        this.detailsDate = document.getElementById('details-date');
        this.detailsPath = document.getElementById('details-path');
        this.detailsPhotoContainer = document.getElementById('details-photo-container');
        this.editName = document.getElementById('edit-name');
        this.editRelocate = document.getElementById('edit-relocate');
        this.editNotes = document.getElementById('edit-notes');
        this.saveItemBtn = document.getElementById('save-item-btn');
        this.deleteItemBtn = document.getElementById('delete-item-btn');
        this.closeDetailsBtn = document.getElementById('close-details-btn');
    }

    bindEvents() {
        // Auth Events
        this.authForm.addEventListener('submit', (e) => this.handleAuthSubmission(e));
        this.authToggleBtn.addEventListener('click', () => this.toggleAuthMode());
        this.logoutBtn.addEventListener('click', () => this.handleLogout());

        // App Events
        this.searchInput.addEventListener('input', (e) => {
            this.currentSearch = e.target.value.toLowerCase();
            this.render();
        });

        this.voiceBtn.addEventListener('click', () => this.startVoiceRecognition());

        this.addFab.addEventListener('click', () => {
            this.speedDialContainer.classList.toggle('active');
        });

        this.addLocationBtn.addEventListener('click', () => {
            this.speedDialContainer.classList.remove('active');
            this.openModal('location');
        });

        this.addItemBtn.addEventListener('click', () => {
            this.speedDialContainer.classList.remove('active');
            this.openModal('item');
        });

        this.cancelBtn.addEventListener('click', () => this.closeModal());
        this.modalOverlay.addEventListener('click', (e) => {
            if (e.target === this.modalOverlay) this.closeModal();
        });

        this.entryType.addEventListener('change', () => this.handleTypeChange());

        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEntry();
        });

        this.expandAllBtn.addEventListener('click', () => this.toggleAll(false));
        this.collapseAllBtn.addEventListener('click', () => this.toggleAll(true));

        this.modalVoiceBtn.addEventListener('click', () => this.startModalVoiceInput());
        this.photoInput.addEventListener('change', (e) => this.handlePhotoUpload(e));

        this.closeLightboxBtn.addEventListener('click', () => {
            this.lightboxOverlay.classList.remove('active');
        });
        this.lightboxOverlay.addEventListener('click', (e) => {
            if (e.target === this.lightboxOverlay) this.lightboxOverlay.classList.remove('active');
        });

        // Item Details Events
        this.closeDetailsBtn.addEventListener('click', () => this.detailsOverlay.classList.remove('active'));
        this.saveItemBtn.addEventListener('click', () => this.saveItemChanges());
        this.deleteItemBtn.addEventListener('click', () => this.deleteItem());
    }

    async handleAuthSubmission(e) {
        e.preventDefault();
        const email = this.authEmail.value;
        const password = this.authPassword.value;
        
        try {
            if (this.isRegisterMode) {
                await this.auth.createUserWithEmailAndPassword(email, password);
            } else {
                await this.auth.signInWithEmailAndPassword(email, password);
            }
        } catch (error) {
            alert(error.message);
        }
    }

    toggleAuthMode() {
        this.isRegisterMode = !this.isRegisterMode;
        if (this.isRegisterMode) {
            this.authSubtitle.textContent = "Create an account to save your things";
            this.authSubmitBtn.textContent = "Register";
            this.authToggleText.textContent = "Already have an account?";
            this.authToggleBtn.textContent = "Login";
        } else {
            this.authSubtitle.textContent = "Login to access your memories";
            this.authSubmitBtn.textContent = "Login";
            this.authToggleText.textContent = "Don't have an account?";
            this.authToggleBtn.textContent = "Register";
        }
    }

    async handleLogout() {
        try {
            await this.auth.signOut();
        } catch (error) {
            console.error("Logout failed", error);
        }
    }

    async loadUserData() {
        if (!this.user) return;
        
        // The requested path: /users/[UID]/my_data/main
        const dataPath = `users/${this.user.uid}/my_data/main`;
        console.log("Loading data from:", dataPath);

        this.db.doc(dataPath).onSnapshot((doc) => {
            if (doc.exists) {
                console.log("Data received from Firestore (Compat)");
                this.data = doc.data();
                this.render();
            } else {
                // Handle new user or empty data
                this.data = { locations: [] };
                this.render();
            }
        }, (error) => {
            console.error("Firestore onSnapshot error:", error);
        });
        
        // Check for migration from localStorage
        const localData = JSON.parse(localStorage.getItem('memory_data'));
        if (localData && localData.locations && localData.locations.length > 0) {
            const docSnap = await this.db.doc(dataPath).get();
            if (!docSnap.exists) {
                if (confirm("Found existing local data. Would you like to sync it to your cloud account?")) {
                    await this.db.doc(dataPath).set(localData);
                    localStorage.removeItem('memory_data');
                    console.log("Migration successful");
                }
            }
        }
    }

    async saveData() {
        if (!this.user) return;
        const dataPath = `users/${this.user.uid}/my_data/main`;
        try {
            await this.db.doc(dataPath).set(this.data);
        } catch (error) {
            console.error("Error saving data:", error);
        }
    }

    handleTypeChange() {
        const type = this.entryType.value;
        const nameLabel = document.getElementById('name-label');

        if (type === 'location') {
            this.parentGroup.style.display = 'none';
            nameLabel.textContent = 'Location Name';
        } else if (type === 'sublocation') {
            this.parentGroup.style.display = 'block';
            nameLabel.textContent = 'Sub-Location Name';
            this.populateParentSelect('location');
        } else {
            this.parentGroup.style.display = 'block';
            nameLabel.textContent = 'Item Name';
            this.populateParentSelect('any');
        }
    }

    populateParentSelect(filter) {
        this.parentSelect.innerHTML = '';
        const flatten = (locs, depth = 0) => {
            let options = [];
            locs.forEach(l => {
                options.push({ id: l.id, name: `${'-'.repeat(depth)} ${l.name}`, type: 'location' });
                if (l.subLocations) {
                    options = [...options, ...flatten(l.subLocations, depth + 1)];
                }
            });
            return options;
        };

        const allLocs = flatten(this.data.locations);
        allLocs.forEach(l => {
            const opt = document.createElement('option');
            opt.value = l.id;
            opt.textContent = l.name;
            this.parentSelect.appendChild(opt);
        });
    }

    openModal(defaultType = 'location', defaultParentId = null) {
        this.modalOverlay.classList.add('active');
        this.entryType.value = defaultType;
        this.currentPhoto = null;
        this.photoPreview.innerHTML = '';
        this.photoInput.value = '';
        document.getElementById('entry-notes').value = '';

        if (defaultParentId) {
            this.handleTypeChange();
            this.parentSelect.value = defaultParentId;
        } else {
            this.handleTypeChange();
        }
    }

    closeModal() {
        this.modalOverlay.classList.remove('active');
        this.form.reset();
    }

    generateId() {
        return '_' + Math.random().toString(36).substr(2, 9);
    }

    saveEntry() {
        const type = this.entryType.value;
        const name = document.getElementById('entry-name').value;
        const notes = document.getElementById('entry-notes').value;
        const parentId = this.parentSelect.value;

        if (type === 'location') {
            this.data.locations.push({
                id: this.generateId(),
                userId: this.user.uid,
                name,
                notes,
                items: [],
                subLocations: [],
                isCollapsed: true,
                photo: this.currentPhoto,
                dateAdded: new Date().toLocaleDateString()
            });
        } else {
            this.addToParent(this.data.locations, parentId, type, name, this.currentPhoto, notes);
        }

        this.saveData();
        this.render(); // Optimistic UI
        this.closeModal();
    }

    addToParent(locs, parentId, type, name, photo, notes) {
        for (let loc of locs) {
            if (loc.id === parentId) {
                if (type === 'sublocation') {
                    loc.subLocations.push({
                        id: this.generateId(),
                        userId: this.user.uid,
                        name,
                        notes,
                        items: [],
                        subLocations: [],
                        isCollapsed: true,
                        photo: photo,
                        dateAdded: new Date().toLocaleDateString()
                    });
                } else {
                    loc.items.push({
                        id: this.generateId(),
                        userId: this.user.uid,
                        name,
                        photo,
                        notes: notes || '',
                        dateAdded: new Date().toLocaleDateString()
                    });
                }
                return true;
            }
            if (loc.subLocations && this.addToParent(loc.subLocations, parentId, type, name, photo, notes)) {
                return true;
            }
        }
        return false;
    }

    startVoiceRecognition() {
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            alert("Voice recognition is not supported in this browser.");
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        this.voiceBtn.classList.add('recording');

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript.toLowerCase();
            this.searchInput.value = transcript;
            this.currentSearch = transcript;
            this.render();
            this.voiceBtn.classList.remove('recording');
        };

        recognition.onend = () => this.voiceBtn.classList.remove('recording');
        recognition.onerror = () => this.voiceBtn.classList.remove('recording');
        recognition.start();
    }

    startModalVoiceInput() {
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            alert("Voice recognition is not supported.");
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';

        this.modalVoiceBtn.classList.add('recording');

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            this.entryNameInput.value = transcript;
            this.modalVoiceBtn.classList.remove('recording');
        };

        recognition.onend = () => this.modalVoiceBtn.classList.remove('recording');
        recognition.onerror = () => this.modalVoiceBtn.classList.remove('recording');

        recognition.start();
    }

    handlePhotoUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 400;
                let width = img.width;
                let height = img.height;

                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                this.currentPhoto = canvas.toDataURL('image/jpeg', 0.7);
                this.photoPreview.innerHTML = `<img src="${this.currentPhoto}" alt="Preview">`;
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }

    render() {
        if (!this.locationsDisplay) return;
        this.locationsDisplay.innerHTML = '';

        if (this.currentSearch) {
            this.renderSearchResults();
        } else {
            this.renderHierarchy();
        }
    }

    renderHierarchy() {
        const locations = this.data.locations || [];
        if (locations.length === 0) {
            this.locationsDisplay.innerHTML = `
                <div class="placeholder-text" style="text-align: center; color: var(--text-dim); margin-top: 2rem;">
                    Your memory bank is empty. Click + to start!
                </div>
            `;
            return;
        }

        locations.forEach(loc => {
            this.locationsDisplay.appendChild(this.createLocationCard(loc));
        });
    }

    renderSearchResults() {
        const results = this.findAllMatchingItems(this.currentSearch, this.data.locations || []);

        if (results.length === 0) {
            this.locationsDisplay.innerHTML = `
                <div class="no-results">
                    No items found matching "<span>${this.currentSearch}</span>"
                </div>
            `;
            return;
        }

        const header = document.createElement('div');
        header.className = 'search-results-header';
        header.innerHTML = `<h2>Search Results for "<span>${this.currentSearch}</span>"</h2>`;
        this.locationsDisplay.appendChild(header);

        results.forEach(res => {
            this.locationsDisplay.appendChild(this.createResultCard(res.item, res.path));
        });
    }

    findAllMatchingItems(query, locs, currentPath = []) {
        let results = [];
        locs.forEach(loc => {
            const newPath = [...currentPath, loc.name];
            loc.items.forEach(it => {
                const itemName = (typeof it === 'string') ? it : it.name;
                if (itemName.toLowerCase().includes(query.toLowerCase())) {
                    results.push({ item: it, path: newPath.join(' <span class="path-separator">></span> ') });
                }
            });
            if (loc.subLocations && loc.subLocations.length > 0) {
                results = [...results, ...this.findAllMatchingItems(query, loc.subLocations, newPath)];
            }
        });
        return results;
    }

    createResultCard(item, pathString) {
        const itemName = (typeof item === 'string') ? item : item.name;
        const itemPhoto = (typeof item === 'string') ? null : item.photo;
        const card = document.createElement('div');
        card.className = 'result-card';
        card.innerHTML = `
            ${itemPhoto ? `<img src="${itemPhoto}" class="thumbnail" alt="${itemName}">` : ''}
            <div class="result-info">
                <span class="result-name">${itemName}</span>
                <div class="result-path">${pathString}</div>
            </div>
        `;
        if (itemPhoto) {
            card.querySelector('.thumbnail').addEventListener('click', (e) => {
                e.stopPropagation();
                this.enlargedPhoto.src = itemPhoto;
                this.lightboxOverlay.classList.add('active');
            });
        }
        return card;
    }

    createLocationCard(loc, isSub = false) {
        if (loc.isCollapsed === undefined) loc.isCollapsed = true;
        const card = document.createElement('div');
        card.className = isSub ? 'location-card sub-location' : 'location-card';
        if (loc.isCollapsed) card.classList.add('collapsed');

        if (isSub) {
            card.style.marginLeft = '1.5rem';
            card.style.marginTop = '1rem';
            card.style.borderStyle = 'dashed';
        }

        let itemsHtml = (loc.items || []).map(it => {
            const name = (typeof it === 'string') ? it : it.name;
            const photo = (typeof it === 'string') ? null : it.photo;
            const id = (typeof it === 'string') ? null : it.id;
            return `
                <span class="item-tag" data-id="${id}">
                    ${photo ? `<img src="${photo}" class="thumbnail" alt="${name}">` : ''}
                    ${name}
                </span>
            `;
        }).join('');

        card.innerHTML = `
            <div class="location-header" style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
                <div class="location-name-container">
                    <svg class="chevron" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>
                    </svg>
                    ${loc.photo ? `<img src="${loc.photo}" class="thumbnail" alt="${loc.name}">` : ''}
                    <span class="location-name">${loc.name}</span>
                </div>
                <button class="inline-add-btn" title="Add Item here">
                    <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"></path>
                    </svg>
                    <span>Add Item</span>
                </button>
            </div>
            <div class="location-content">
                ${loc.notes ? `<div class="location-desc">${loc.notes}</div>` : ''}
                <div class="items-tag-list">${itemsHtml}</div>
                <div class="sub-locations-container"></div>
            </div>
        `;

        card.querySelectorAll('.item-tag').forEach(tag => {
            tag.addEventListener('click', (e) => {
                const itemId = tag.getAttribute('data-id');
                if (itemId) {
                    e.stopPropagation();
                    this.openItemDetails(itemId);
                }
            });
        });

        card.querySelector('.location-header').addEventListener('click', (e) => {
            if (e.target.closest('.inline-add-btn')) return;
            loc.isCollapsed = !loc.isCollapsed;
            this.render();
            this.saveData();
        });

        card.querySelector('.inline-add-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.openModal('item', loc.id);
        });

        const subContainer = card.querySelector('.sub-locations-container');
        if (loc.subLocations && loc.subLocations.length > 0) {
            loc.subLocations.forEach(sl => {
                subContainer.appendChild(this.createLocationCard(sl, true));
            });
        }
        return card;
    }

    toggleAll(collapsed) {
        const toggle = (locs) => {
            locs.forEach(l => {
                l.isCollapsed = collapsed;
                if (l.subLocations) toggle(l.subLocations);
            });
        };
        toggle(this.data.locations);
        this.render();
        this.saveData();
    }

    openItemDetails(itemId) {
        const itemData = this.findItemById(this.data.locations, itemId);
        if (!itemData) return;
        this.currentItemId = itemId;
        const { item, path } = itemData;
        this.detailsOverlay.classList.add('active');
        this.detailsName.textContent = item.name;
        this.detailsDate.textContent = item.dateAdded || 'Unknown';
        this.detailsPath.innerHTML = path.join(' > ');
        this.detailsPhotoContainer.innerHTML = item.photo ? `<img src="${item.photo}" alt="${item.name}">` : '<div class="placeholder-text" style="display:flex; align-items:center; justify-content:center; height:100%;">No Photo</div>';
        this.editName.value = item.name;
        this.editNotes.value = item.notes || '';
        this.editRelocate.innerHTML = '<option value="">(Keep Current Location)</option>';
        const allLocs = this.flattenLocations(this.data.locations);
        allLocs.forEach(l => {
            const opt = document.createElement('option');
            opt.value = l.id;
            opt.textContent = l.name;
            this.editRelocate.appendChild(opt);
        });
    }

    findItemById(locs, itemId, currentPath = []) {
        for (let loc of locs) {
            const path = [...currentPath, loc.name];
            const item = loc.items.find(it => it.id === itemId);
            if (item) return { item, path, loc };
            if (loc.subLocations) {
                const found = this.findItemById(loc.subLocations, itemId, path);
                if (found) return found;
            }
        }
        return null;
    }

    flattenLocations(locs, depth = 0) {
        let options = [];
        locs.forEach(l => {
            options.push({ id: l.id, name: `${'-'.repeat(depth * 2)} ${l.name}` });
            if (l.subLocations) {
                options = [...options, ...this.flattenLocations(l.subLocations, depth + 1)];
            }
        });
        return options;
    }

    saveItemChanges() {
        const itemData = this.findItemById(this.data.locations, this.currentItemId);
        if (!itemData) return;
        const { item, loc } = itemData;
        const newParentId = this.editRelocate.value;
        item.name = this.editName.value;
        item.notes = this.editNotes.value;
        if (newParentId) {
            loc.items = loc.items.filter(it => it.id !== this.currentItemId);
            this.addItemToLocById(this.data.locations, newParentId, item);
        }
        this.saveData();
        this.detailsOverlay.classList.remove('active');
        this.render();
    }

    addItemToLocById(locs, targetId, item) {
        for (let loc of locs) {
            if (loc.id === targetId) {
                loc.items.push(item);
                return true;
            }
            if (loc.subLocations && this.addItemToLocById(loc.subLocations, targetId, item)) return true;
        }
        return false;
    }

    deleteItem() {
        if (!confirm('Are you sure you want to delete this item?')) return;
        const remove = (locs) => {
            for (let loc of locs) {
                const initialLen = loc.items.length;
                loc.items = loc.items.filter(it => it.id !== this.currentItemId);
                if (loc.items.length !== initialLen) return true;
                if (loc.subLocations && remove(loc.subLocations)) return true;
            }
            return false;
        };
        remove(this.data.locations);
        this.saveData();
        this.detailsOverlay.classList.remove('active');
        this.render();
    }
}

// Start the app
window.addEventListener('DOMContentLoaded', () => {
    new MemoryApp();
});

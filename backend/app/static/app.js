// ==========================================
// MARKITDOWN STUDIO - FRONTEND LOGIC
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fileDetails = document.getElementById('fileDetails');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');
    const btnRemoveFile = document.getElementById('btnRemoveFile');
    
    const folderDropZone = document.getElementById('folderDropZone');
    const folderInput = document.getElementById('folderInput');
    const folderDetails = document.getElementById('folderDetails');
    const folderName = document.getElementById('folderName');
    const folderSize = document.getElementById('folderSize');
    const btnRemoveFolder = document.getElementById('btnRemoveFolder');
    
    const urlInput = document.getElementById('urlInput');
    const btnClearUrl = document.getElementById('btnClearUrl');
    
    const btnConvert = document.getElementById('btnConvert');
    
    const statusContainer = document.getElementById('statusContainer');
    const statusLabel = document.getElementById('statusLabel');
    const statusPercent = document.getElementById('statusPercent');
    const progressBarFill = document.getElementById('progressBarFill');
    const consoleBox = document.getElementById('consoleBox');
    
    const outputFileInfo = document.getElementById('outputFileInfo');
    const btnCopy = document.getElementById('btnCopy');
    const btnDownload = document.getElementById('btnDownload');
    
    const markdownTextarea = document.getElementById('markdownTextarea');
    const htmlPreview = document.getElementById('htmlPreview');
    const lineNumbers = document.getElementById('lineNumbers');
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = {
        raw: document.getElementById('tabContentRaw'),
        preview: document.getElementById('tabContentPreview')
    };
    
    const historyList = document.getElementById('historyList');
    const toastContainer = document.getElementById('toastContainer');
    const statusIndicator = document.getElementById('statusIndicator');

    // App State
    let selectedFile = null;
    let selectedFiles = []; // For folder upload
    let activeTab = 'raw';
    let currentMarkdown = '';
    let currentDocumentName = '';
    let conversionHistory = [];

    // Constants for Filtering
    const ALLOWED_EXTENSIONS = new Set([
        '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.html', '.css', '.scss', '.sass', '.less',
        '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.go', '.rb', '.php', '.swift', '.kt', 
        '.rs', '.dart', '.sql', '.sh', '.bat', '.ps1', '.json', '.xml', '.yaml', '.yml', '.toml', '.ini',
        '.txt', '.md', '.csv', '.docx', '.pptx', '.pdf', '.rtf'
    ]);

    const DEFAULT_IGNORES = [
        /(?:^|\/)\.git(?:$|\/)/,
        /(?:^|\/)node_modules(?:$|\/)/,
        /(?:^|\/)__pycache__(?:$|\/)/,
        /(?:^|\/)venv(?:$|\/)/,
        /(?:^|\/)\.venv(?:$|\/)/,
        /(?:^|\/)env(?:$|\/)/,
        /(?:^|\/)\.env(?:$|\/)/,
        /(?:^|\/)dist(?:$|\/)/,
        /(?:^|\/)build(?:$|\/)/,
        /(?:^|\/)target(?:$|\/)/,
        /(?:^|\/)\.idea(?:$|\/)/,
        /(?:^|\/)\.vscode(?:$|\/)/
    ];

    // Initialize application
    initApp();

    function initApp() {
        if (window.location.protocol === 'file:') {
            showFileProtocolWarning();
        }
        loadHistory();
        setupEventListeners();
        checkBackendHealth();
    }

    function showFileProtocolWarning() {
        const warningDiv = document.createElement('div');
        warningDiv.className = 'file-warning-overlay';
        warningDiv.innerHTML = `
            <div class="file-warning-modal">
                <div class="file-warning-icon">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2">
                        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                        <line x1="12" y1="9" x2="12" y2="13"></line>
                        <line x1="12" y1="17" x2="12.01" y2="17"></line>
                    </svg>
                </div>
                <h2>Local File Access Detected</h2>
                <p>Web browsers restrict local pages (<code>file://</code>) from communicating with backend services for security reasons.</p>
                <p class="instruction">To run MarkItDown Studio and start the backend server automatically, please double-click the launcher script in your project folder:</p>
                <div class="file-path-box">
                    <code>Launch_MarkItDown_Studio.bat</code>
                </div>
                <div class="warning-buttons">
                    <button class="btn-primary" id="btnDismissWarning">CONTINUE ANYWAY</button>
                </div>
            </div>
        `;
        document.body.appendChild(warningDiv);
        
        document.getElementById('btnDismissWarning').addEventListener('click', () => {
            warningDiv.remove();
        });
    }

    // Health check on backend
    async function checkBackendHealth() {
        try {
            const res = await fetch('/api/health');
            if (res.ok) {
                const data = await res.json();
                if (data.status === 'healthy') {
                    setSystemStatus(true, 'SYSTEM ONLINE');
                } else {
                    setSystemStatus(false, 'PARSER DOWN');
                }
            } else {
                setSystemStatus(false, 'SERVER ERROR');
            }
        } catch (err) {
            setSystemStatus(false, 'OFFLINE');
        }
    }

    function setSystemStatus(isOnline, text) {
        const dot = statusIndicator.querySelector('.status-dot');
        const label = statusIndicator.querySelector('.status-text');
        
        label.textContent = text;
        if (isOnline) {
            dot.className = 'status-dot pulsing';
            statusIndicator.style.borderColor = 'rgba(6, 182, 212, 0.2)';
            statusIndicator.style.background = 'rgba(6, 182, 212, 0.06)';
            statusIndicator.style.color = 'var(--accent-cyan-hover)';
        } else {
            dot.className = 'status-dot';
            dot.style.backgroundColor = '#ef4444';
            dot.style.boxShadow = '0 0 8px #ef4444';
            statusIndicator.style.borderColor = 'rgba(239, 68, 68, 0.2)';
            statusIndicator.style.background = 'rgba(239, 68, 68, 0.06)';
            statusIndicator.style.color = '#ef4444';
        }
    }

    // Event Listeners Setup
    function setupEventListeners() {
        // Drop Zone Click
        dropZone.addEventListener('click', (e) => {
            if (selectedFile) return; // Ignore click if a file is already loaded
            if (e.target.closest('.btn-remove')) return; // Ignore if clicking remove
            fileInput.click();
        });

        // File Input Change
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleFileSelect(e.target.files[0]);
            }
        });

        // Drag and Drop Effects
        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!selectedFile) {
                    dropZone.classList.add('drag-over');
                }
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZone.classList.remove('drag-over');
            }, false);
        });

        dropZone.addEventListener('drop', (e) => {
            if (selectedFile) return;
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files.length > 0) {
                handleFileSelect(files[0]);
            }
        });

        // Remove File Button
        btnRemoveFile.addEventListener('click', (e) => {
            e.stopPropagation();
            clearFileSelection();
        });

        // Folder Drop Zone Click
        folderDropZone.addEventListener('click', (e) => {
            if (selectedFiles.length > 0 || selectedFile) return;
            if (e.target.closest('.btn-remove')) return;
            folderInput.click();
        });

        // Folder Input Change
        folderInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleFolderSelect(e.target.files);
            }
        });

        // Remove Folder Button
        btnRemoveFolder.addEventListener('click', (e) => {
            e.stopPropagation();
            clearFolderSelection();
        });

        // URL Input handler
        urlInput.addEventListener('input', () => {
            const val = urlInput.value.trim();
            if (val) {
                btnClearUrl.style.display = 'flex';
                // Disable file inputs to prevent mixed mode
                dropZone.style.opacity = '0.5';
                dropZone.style.pointerEvents = 'none';
                folderDropZone.style.opacity = '0.5';
                folderDropZone.style.pointerEvents = 'none';
                updateConvertButtonState();
            } else {
                btnClearUrl.style.display = 'none';
                dropZone.style.opacity = '1';
                dropZone.style.pointerEvents = 'auto';
                folderDropZone.style.opacity = '1';
                folderDropZone.style.pointerEvents = 'auto';
                updateConvertButtonState();
            }
        });

        // URL Input Clear
        btnClearUrl.addEventListener('click', () => {
            urlInput.value = '';
            btnClearUrl.style.display = 'none';
            dropZone.style.opacity = '1';
            dropZone.style.pointerEvents = 'auto';
            folderDropZone.style.opacity = '1';
            folderDropZone.style.pointerEvents = 'auto';
            updateConvertButtonState();
        });

        // Convert Button Click
        btnConvert.addEventListener('click', startConversion);

        // Copy Code Button
        btnCopy.addEventListener('click', copyMarkdownToClipboard);

        // Download Button
        btnDownload.addEventListener('click', downloadMarkdownFile);

        // Tab switches
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.tab;
                switchTab(tab);
            });
        });
    }

    // Helper Filtering Functions
    function readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = e => reject(e);
            reader.readAsText(file);
        });
    }

    function parseGitignore(content) {
        const rules = content.split('\n')
            .map(line => line.trim())
            .filter(line => line && !line.startsWith('#'));
        
        return rules.map(rule => {
            let isDir = rule.endsWith('/');
            if (isDir) rule = rule.slice(0, -1);
            let isNegated = rule.startsWith('!');
            if (isNegated) rule = rule.slice(1);
            
            let regexStr = rule.replace(/[.+^${}()|[\]\\]/g, '\\$&')
                               .replace(/\*/g, '.*')
                               .replace(/\?/g, '.');
            
            if (!rule.startsWith('/')) {
                regexStr = '(?:^|\\/)' + regexStr + '(?:\\/|$)';
            } else {
                regexStr = '^' + regexStr.slice(1) + '(?:\\/|$)';
            }
            return { regex: new RegExp(regexStr), isNegated };
        });
    }

    function isFileIgnored(path, rules) {
        for (const defaultRegex of DEFAULT_IGNORES) {
            if (defaultRegex.test(path)) return true;
        }
        let ignored = false;
        for (const rule of rules) {
            if (rule.regex.test(path)) {
                ignored = !rule.isNegated;
            }
        }
        return ignored;
    }

    // Handle File Selection
    function handleFileSelect(file) {
        selectedFile = file;
        selectedFiles = []; // Clear folder if any
        fileName.textContent = file.name;
        fileSize.textContent = formatBytes(file.size);
        
        // Hide upload content, show file details
        dropZone.querySelector('.drop-zone-content').style.display = 'none';
        fileDetails.style.display = 'flex';
        dropZone.style.borderStyle = 'solid';
        
        // Disable other inputs
        urlInput.disabled = true;
        urlInput.closest('.url-input-container').style.opacity = '0.5';
        folderDropZone.style.opacity = '0.5';
        folderDropZone.style.pointerEvents = 'none';
        
        updateConvertButtonState();
        showToast('info', `Selected file: ${file.name}`);
    }

    // Clear Selected File
    function clearFileSelection() {
        selectedFile = null;
        fileInput.value = '';
        
        // Restore upload content, hide file details
        dropZone.querySelector('.drop-zone-content').style.display = 'flex';
        fileDetails.style.display = 'none';
        dropZone.style.borderStyle = 'dashed';
        
        // Enable other inputs
        urlInput.disabled = false;
        urlInput.closest('.url-input-container').style.opacity = '1';
        folderDropZone.style.opacity = '1';
        folderDropZone.style.pointerEvents = 'auto';
        
        updateConvertButtonState();
    }

    // Handle Folder Selection
    async function handleFolderSelect(files) {
        selectedFile = null; // Clear single file if any
        
        const allFiles = Array.from(files);
        let gitignoreRules = [];
        
        // Show processing state
        folderName.textContent = "Analyzing folder...";
        folderSize.textContent = "Filtering files...";
        folderDropZone.querySelector('.drop-zone-content').style.display = 'none';
        folderDetails.style.display = 'flex';
        folderDropZone.style.borderStyle = 'solid';
        btnConvert.disabled = true;

        // Process .gitignore files
        const gitignoreFiles = allFiles.filter(f => f.name === '.gitignore');
        for (const gitignoreFile of gitignoreFiles) {
            try {
                const content = await readFileAsText(gitignoreFile);
                gitignoreRules = gitignoreRules.concat(parseGitignore(content));
            } catch (e) {
                console.error("Failed to read .gitignore:", e);
            }
        }

        // Apply filters
        selectedFiles = allFiles.filter(f => {
            const path = f.webkitRelativePath || f.name;
            if (isFileIgnored(path, gitignoreRules)) return false;
            
            const lastDot = f.name.lastIndexOf('.');
            if (lastDot === -1) return false;
            
            const ext = f.name.substring(lastDot).toLowerCase();
            return ALLOWED_EXTENSIONS.has(ext);
        });
        
        // Get folder name
        let fName = 'Selected Folder';
        if (allFiles.length > 0 && allFiles[0].webkitRelativePath) {
            fName = allFiles[0].webkitRelativePath.split('/')[0];
        }
        
        let totalSize = 0;
        selectedFiles.forEach(f => totalSize += f.size);
        
        folderName.textContent = fName;
        folderSize.textContent = `${selectedFiles.length} files (${formatBytes(totalSize)})`;
        
        // Disable other inputs
        urlInput.disabled = true;
        urlInput.closest('.url-input-container').style.opacity = '0.5';
        dropZone.style.opacity = '0.5';
        dropZone.style.pointerEvents = 'none';
        
        updateConvertButtonState();
        showToast('info', `Selected folder: ${fName} (${selectedFiles.length} valid files)`);
    }

    // Clear Selected Folder
    function clearFolderSelection() {
        selectedFiles = [];
        folderInput.value = '';
        
        // Restore upload content, hide folder details
        folderDropZone.querySelector('.drop-zone-content').style.display = 'flex';
        folderDetails.style.display = 'none';
        folderDropZone.style.borderStyle = 'dashed';
        
        // Enable other inputs
        urlInput.disabled = false;
        urlInput.closest('.url-input-container').style.opacity = '1';
        dropZone.style.opacity = '1';
        dropZone.style.pointerEvents = 'auto';
        
        updateConvertButtonState();
    }

    // Update the conversion button disabled status
    function updateConvertButtonState() {
        const hasFile = selectedFile !== null;
        const hasFolder = selectedFiles.length > 0;
        const hasUrl = urlInput.value.trim() !== '';
        btnConvert.disabled = !(hasFile || hasFolder || hasUrl);
    }

    // Formatting Bytes to Readable size
    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    // Switch Tabs: Raw vs Preview
    function switchTab(tab) {
        activeTab = tab;
        tabBtns.forEach(btn => {
            if (btn.dataset.tab === tab) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        
        if (tab === 'raw') {
            tabContents.raw.style.display = 'flex';
            tabContents.preview.style.display = 'none';
        } else {
            tabContents.raw.style.display = 'none';
            tabContents.preview.style.display = 'flex';
        }
    }

    // Toast Notifications System
    function showToast(type, message) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let iconMarkup = '';
        if (type === 'success') {
            iconMarkup = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        } else if (type === 'error') {
            iconMarkup = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
        } else {
            iconMarkup = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
        }
        
        toast.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                ${iconMarkup}
                <span>${message}</span>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        // Remove toast after 4 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => {
                toastContainer.removeChild(toast);
            }, 300);
        }, 4000);
    }

    // Start Conversion Trigger
    async function startConversion() {
        if (!selectedFile && selectedFiles.length === 0 && !urlInput.value.trim()) return;

        // Reset UI status
        statusContainer.style.display = 'flex';
        statusPercent.textContent = '0%';
        progressBarFill.style.width = '0%';
        progressBarFill.closest('.progress-bar-container').classList.add('animating');
        consoleBox.innerHTML = '';
        
        btnConvert.disabled = true;
        
        logToConsole('Initializing MarkItDown connection...', 'info');
        
        const isUrl = urlInput.value.trim() !== '';
        const isFolder = selectedFiles.length > 0;
        
        // Simulate progress logs while waiting for endpoint
        let progress = 5;
        const progressTimer = setInterval(() => {
            if (progress < 90) {
                progress += Math.floor(Math.random() * 8) + 2;
                if (progress > 90) progress = 90;
                statusPercent.textContent = `${progress}%`;
                progressBarFill.style.width = `${progress}%`;
                
                if (progress === 25) {
                    logToConsole('Loading files and matching system extensions...', 'info');
                } else if (progress === 50) {
                    logToConsole('Calling local parser backend (MarkItDown)...', 'info');
                } else if (progress === 75) {
                    logToConsole('Extracting structural elements and document trees...', 'info');
                }
            }
        }, 300);

        try {
            let res;
            if (isUrl) {
                const targetUrl = urlInput.value.trim();
                currentDocumentName = targetUrl.replace(/https?:\/\/(www\.)?/, '').substring(0, 30) + '...';
                logToConsole(`Requesting conversion for URL: ${targetUrl}`, 'info');
                
                res = await fetch('/api/convert-url', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: targetUrl })
                });
            } else if (isFolder) {
                let fName = 'folder';
                if (selectedFiles[0].webkitRelativePath) {
                    fName = selectedFiles[0].webkitRelativePath.split('/')[0];
                }
                currentDocumentName = fName;
                logToConsole(`Uploading folder with ${selectedFiles.length} files...`, 'info');
                
                const formData = new FormData();
                selectedFiles.forEach(f => {
                    formData.append('files', f);
                });
                
                res = await fetch('/api/convert-folder', {
                    method: 'POST',
                    body: formData
                });
            } else {
                currentDocumentName = selectedFile.name;
                logToConsole(`Uploading and parsing file: ${selectedFile.name} (${formatBytes(selectedFile.size)})`, 'info');
                
                const formData = new FormData();
                formData.append('file', selectedFile);
                
                res = await fetch('/api/convert', {
                    method: 'POST',
                    body: formData
                });
            }

            clearInterval(progressTimer);

            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    // Update progress completion
                    statusPercent.textContent = '100%';
                    progressBarFill.style.width = '100%';
                    progressBarFill.closest('.progress-bar-container').classList.remove('animating');
                    logToConsole('Conversion complete! Structural Markdown generated.', 'success');
                    
                    // Save content
                    currentMarkdown = data.content;
                    displayMarkdown(currentMarkdown, currentDocumentName);
                    
                    // Enable action buttons
                    btnCopy.disabled = false;
                    btnDownload.disabled = false;
                    
                    // Save to history list
                    addToHistory(currentDocumentName, currentMarkdown);
                    showToast('success', 'Conversion successful!');
                } else {
                    throw new Error(data.detail || 'Conversion failed on server');
                }
            } else {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.detail || `Server error: ${res.statusText}`);
            }

        } catch (err) {
            clearInterval(progressTimer);
            progressBarFill.closest('.progress-bar-container').classList.remove('animating');
            progressBarFill.style.width = '0%';
            statusPercent.textContent = 'ERROR';
            logToConsole(`Error: ${err.message}`, 'error');
            showToast('error', `Conversion failed: ${err.message}`);
        } finally {
            btnConvert.disabled = false;
        }
    }

    // Log lines to custom console
    function logToConsole(message, type = 'info') {
        const line = document.createElement('div');
        line.className = `console-line ${type}`;
        line.textContent = `> ${message}`;
        consoleBox.appendChild(line);
        consoleBox.scrollTop = consoleBox.scrollHeight;
    }

    // Display Markdown Output in Textarea and Preview
    function displayMarkdown(markdownText, filename) {
        markdownTextarea.value = markdownText;
        outputFileInfo.textContent = filename;
        
        // Update Line Numbers
        updateLineNumbers(markdownText);
        
        // Render Preview HTML
        if (window.marked) {
            htmlPreview.innerHTML = marked.parse(markdownText);
        } else {
            htmlPreview.innerHTML = `<pre>${escapeHtml(markdownText)}</pre>`;
        }
    }

    // Generate Line numbers for Raw textarea
    function updateLineNumbers(text) {
        const lines = text.split('\n');
        const count = Math.max(lines.length, 1);
        let numbersHTML = '';
        for (let i = 1; i <= count; i++) {
            numbersHTML += `<span>${i}</span>`;
        }
        lineNumbers.innerHTML = numbersHTML;
    }

    // Sync line numbering scroll with textarea scroll
    markdownTextarea.addEventListener('scroll', () => {
        lineNumbers.scrollTop = markdownTextarea.scrollTop;
    });

    function escapeHtml(unsafe) {
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }

    // Copy to Clipboard
    function copyMarkdownToClipboard() {
        if (!currentMarkdown) return;
        navigator.clipboard.writeText(currentMarkdown)
            .then(() => {
                showToast('success', 'Markdown copied to clipboard!');
            })
            .catch(err => {
                showToast('error', 'Failed to copy markdown.');
            });
    }

    // Download .md File
    function downloadMarkdownFile() {
        if (!currentMarkdown) return;
        
        // Derive clean filename
        let baseName = 'converted_output';
        if (currentDocumentName && currentDocumentName !== 'URL') {
            // Remove extension
            const idx = currentDocumentName.lastIndexOf('.');
            baseName = idx !== -1 ? currentDocumentName.substring(0, idx) : currentDocumentName;
            // Clean up name
            baseName = baseName.replace(/[^a-zA-Z0-9_\-]/g, '_').substring(0, 50);
        }
        
        const blob = new Blob([currentMarkdown], { type: 'text/markdown;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${baseName}.md`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast('success', `Downloaded ${baseName}.md`);
    }

    // History Functions
    function loadHistory() {
        try {
            const cached = localStorage.getItem('markitdown_history');
            if (cached) {
                conversionHistory = JSON.parse(cached);
                renderHistory();
            }
        } catch (err) {
            console.error('Failed to load history from localStorage', err);
        }
    }

    function addToHistory(name, content) {
        // Remove item if it already exists in history
        conversionHistory = conversionHistory.filter(item => item.name !== name);
        
        // Add to start of list
        conversionHistory.unshift({
            name: name,
            content: content,
            timestamp: new Date().getTime()
        });
        
        // Cap history at 5 items
        if (conversionHistory.length > 5) {
            conversionHistory.pop();
        }
        
        try {
            localStorage.setItem('markitdown_history', JSON.stringify(conversionHistory));
        } catch (err) {
            console.error('Failed to save history to localStorage', err);
        }
        
        renderHistory();
    }

    function renderHistory() {
        historyList.innerHTML = '';
        if (conversionHistory.length === 0) {
            historyList.innerHTML = '<span class="history-empty">No recent conversions</span>';
            return;
        }
        
        conversionHistory.forEach(item => {
            const btn = document.createElement('span');
            btn.className = 'history-item';
            btn.textContent = item.name;
            btn.title = `Convert again / Preview ${item.name}`;
            btn.addEventListener('click', () => {
                currentMarkdown = item.content;
                currentDocumentName = item.name;
                displayMarkdown(currentMarkdown, currentDocumentName);
                btnCopy.disabled = false;
                btnDownload.disabled = false;
                switchTab('raw');
                showToast('info', `Loaded from history: ${item.name}`);
            });
            historyList.appendChild(btn);
        });
    }
});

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
    const btnCopyHtml = document.getElementById('btnCopyHtml');
    const btnDownloadHtml = document.getElementById('btnDownloadHtml');
    const btnExportTrigger = document.getElementById('btnExportTrigger');
    const exportDropdownMenu = document.getElementById('exportDropdownMenu');
    const fileOptionsContainer = document.getElementById('fileOptionsContainer');
    const folderOptionsContainer = document.getElementById('folderOptionsContainer');
    
    const btnViewMode = document.getElementById('btnViewMode');
    const btnEditMode = document.getElementById('btnEditMode');
    const rawCodeContainer = document.getElementById('rawCodeContainer');
    const rawMarkdownCode = document.getElementById('rawMarkdownCode');
    
    const markdownTextarea = document.getElementById('markdownTextarea');
    const htmlPreview = document.getElementById('htmlPreview');
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = {
        raw: document.getElementById('tabContentRaw'),
        preview: document.getElementById('tabContentPreview')
    };
    
    const historyList = document.getElementById('historyList');
    const btnClearHistory = document.getElementById('btnClearHistory');
    const toastContainer = document.getElementById('toastContainer');
    const statusIndicator = document.getElementById('statusIndicator');

    // App State
    let selectedFile = null;
    let selectedFiles = []; // For folder upload
    let activeTab = 'raw';
    let editorMode = 'view';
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
                    <code>run.bat</code>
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
                handleFileSelect(e.target.files);
            }
        });

        // Drag and Drop Effects
        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!selectedFile && selectedFiles.length === 0) {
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
            if (selectedFile || selectedFiles.length > 0) return;
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files.length > 0) {
                handleFileSelect(files);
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

        // Copy HTML Button
        btnCopyHtml.addEventListener('click', copyHtmlToClipboard);

        // Download HTML Button
        btnDownloadHtml.addEventListener('click', downloadHtmlFile);

        // View/Edit Mode Buttons
        btnViewMode.addEventListener('click', () => setEditorMode('view'));
        btnEditMode.addEventListener('click', () => setEditorMode('edit'));

        // Style Toggles for Preview Tab
        document.querySelectorAll('.style-toggle-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.target;
                const parent = target.parentElement;
                parent.querySelectorAll('.style-toggle-btn').forEach(b => b.classList.remove('active'));
                target.classList.add('active');
                
                if (target.dataset.theme) {
                    htmlPreview.classList.remove('preview-theme-dark', 'preview-theme-light');
                    htmlPreview.classList.add(`preview-theme-${target.dataset.theme}`);
                } else if (target.dataset.font) {
                    htmlPreview.classList.remove('preview-font-sans', 'preview-font-serif', 'preview-font-mono');
                    htmlPreview.classList.add(`preview-font-${target.dataset.font}`);
                }
            });
        });

        // Toggle Export Dropdown
        btnExportTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            exportDropdownMenu.classList.toggle('show');
        });

        // Close dropdown on click outside
        document.addEventListener('click', () => {
            exportDropdownMenu.classList.remove('show');
        });

        // Clear all history
        btnClearHistory.addEventListener('click', () => {
            if (conversionHistory.length === 0) return;
            conversionHistory = [];
            try {
                localStorage.removeItem('markitdown_history');
            } catch (err) {
                console.error(err);
            }
            renderHistory();
            showToast('success', 'Conversion history cleared!');
        });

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
    function handleFileSelect(files) {
        if (!files) return;
        
        // If files is a FileList or array, handle multiple files
        if (files instanceof FileList || Array.isArray(files)) {
            if (files.length === 1) {
                // If only one file was selected, treat it as single file
                selectedFile = files[0];
                selectedFiles = [];
                fileName.textContent = selectedFile.name;
                fileSize.textContent = formatBytes(selectedFile.size);
                fileOptionsContainer.style.display = 'none';
            } else {
                // Multiple files selected!
                selectedFile = null;
                selectedFiles = Array.from(files);
                
                let totalSize = 0;
                selectedFiles.forEach(f => totalSize += f.size);
                
                fileName.textContent = `${selectedFiles.length} files selected`;
                fileSize.textContent = formatBytes(totalSize);
                
                // Show Batch Options
                fileOptionsContainer.style.display = 'block';
            }
        } else {
            // Fallback for single file object
            selectedFile = files;
            selectedFiles = [];
            fileName.textContent = selectedFile.name;
            fileSize.textContent = formatBytes(selectedFile.size);
            fileOptionsContainer.style.display = 'none';
        }
        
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
        
        const count = selectedFiles.length > 0 ? selectedFiles.length : 1;
        showToast('info', `Selected ${count} file(s)`);
    }

    // Clear Selected File
    function clearFileSelection() {
        selectedFile = null;
        selectedFiles = [];
        fileInput.value = '';
        
        // Restore upload content, hide file details
        dropZone.querySelector('.drop-zone-content').style.display = 'flex';
        fileDetails.style.display = 'none';
        fileOptionsContainer.style.display = 'none';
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
        folderOptionsContainer.style.display = 'block';
        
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
        folderOptionsContainer.style.display = 'none';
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
                let fName = 'batch_files';
                if (selectedFiles[0] && selectedFiles[0].webkitRelativePath) {
                    fName = selectedFiles[0].webkitRelativePath.split('/')[0];
                }
                currentDocumentName = fName;
                logToConsole(`Uploading batch with ${selectedFiles.length} files...`, 'info');
                
                const formData = new FormData();
                selectedFiles.forEach(f => {
                    formData.append('files', f);
                });
                
                let exportType = 'merge';
                if (selectedFiles[0] && selectedFiles[0].webkitRelativePath) {
                    exportType = document.querySelector('input[name="folderExportType"]:checked')?.value || 'merge';
                } else {
                    exportType = document.querySelector('input[name="fileExportType"]:checked')?.value || 'merge';
                }
                formData.append('export_type', exportType);
                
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
                    if (data.export_type === 'zip') {
                        statusPercent.textContent = '100%';
                        progressBarFill.style.width = '100%';
                        progressBarFill.closest('.progress-bar-container').classList.remove('animating');
                        logToConsole('ZIP archive generated successfully! Downloading...', 'success');
                        
                        const byteCharacters = atob(data.content);
                        const byteNumbers = new Array(byteCharacters.length);
                        for (let i = 0; i < byteCharacters.length; i++) {
                            byteNumbers[i] = byteCharacters.charCodeAt(i);
                        }
                        const byteArray = new Uint8Array(byteNumbers);
                        const blob = new Blob([byteArray], {type: "application/zip"});
                        
                        const link = document.createElement("a");
                        link.href = URL.createObjectURL(blob);
                        link.download = data.filename;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        URL.revokeObjectURL(link.href);
                        
                        btnCopy.disabled = true;
                        btnDownload.disabled = true;
                        btnCopyHtml.disabled = true;
                        btnDownloadHtml.disabled = true;
                        btnExportTrigger.disabled = true;
                        
                        showToast('success', 'Folder converted successfully! ZIP downloaded.');
                        return;
                    }
                    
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
                    btnCopyHtml.disabled = false;
                    btnDownloadHtml.disabled = false;
                    btnExportTrigger.disabled = false;
                    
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
        
        // Sync Raw highlighted view
        rawMarkdownCode.textContent = markdownText || 'Your converted Markdown output will appear here...';
        if (editorMode === 'view' && markdownText && window.Prism) {
            Prism.highlightElement(rawMarkdownCode);
        }
        
        // Render Preview HTML
        if (window.marked) {
            htmlPreview.innerHTML = marked.parse(markdownText);
        } else {
            htmlPreview.innerHTML = `<pre>${escapeHtml(markdownText)}</pre>`;
        }
    }

    function setEditorMode(mode) {
        editorMode = mode;
        if (mode === 'view') {
            btnViewMode.classList.add('active');
            btnEditMode.classList.remove('active');
            rawCodeContainer.style.display = 'block';
            markdownTextarea.style.display = 'none';
            // Refresh code highlighting
            rawMarkdownCode.textContent = markdownTextarea.value || 'Your converted Markdown output will appear here...';
            if (markdownTextarea.value && window.Prism) {
                Prism.highlightElement(rawMarkdownCode);
            }
        } else {
            btnEditMode.classList.add('active');
            btnViewMode.classList.remove('active');
            markdownTextarea.style.display = 'block';
            rawCodeContainer.style.display = 'none';
            markdownTextarea.focus();
        }
    }

    // Sync edited text back to state
    markdownTextarea.addEventListener('input', () => {
        currentMarkdown = markdownTextarea.value;
        if (window.marked) {
            htmlPreview.innerHTML = marked.parse(currentMarkdown);
        }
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
            btnClearHistory.style.display = 'none';
            return;
        }
        
        btnClearHistory.style.display = 'block';
        
        conversionHistory.forEach(item => {
            const wrapper = document.createElement('div');
            wrapper.className = 'history-item-wrapper';
            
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
                btnCopyHtml.disabled = false;
                btnDownloadHtml.disabled = false;
                btnExportTrigger.disabled = false;
                switchTab('raw');
                showToast('info', `Loaded from history: ${item.name}`);
            });
            
            const btnDelete = document.createElement('button');
            btnDelete.className = 'btn-delete-history-item';
            btnDelete.innerHTML = '&times;';
            btnDelete.title = `Remove ${item.name} from history`;
            btnDelete.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteHistoryItem(item.name);
            });
            
            wrapper.appendChild(btn);
            wrapper.appendChild(btnDelete);
            historyList.appendChild(wrapper);
        });
    }

    function deleteHistoryItem(name) {
        conversionHistory = conversionHistory.filter(item => item.name !== name);
        try {
            localStorage.setItem('markitdown_history', JSON.stringify(conversionHistory));
        } catch (err) {
            console.error('Failed to save history to localStorage', err);
        }
        renderHistory();
        showToast('info', `Removed ${name} from history`);
    }

    function copyHtmlToClipboard() {
        const htmlContent = window.marked ? marked.parse(currentMarkdown || '') : currentMarkdown;
        if (!htmlContent) return;
        navigator.clipboard.writeText(htmlContent)
            .then(() => {
                showToast('success', 'HTML copied to clipboard!');
            })
            .catch(err => {
                showToast('error', 'Failed to copy HTML.');
            });
    }

    function downloadHtmlFile() {
        const htmlContent = window.marked ? marked.parse(currentMarkdown || '') : currentMarkdown;
        if (!htmlContent) return;
        
        let baseName = 'converted_output';
        if (currentDocumentName && currentDocumentName !== 'URL') {
            const idx = currentDocumentName.lastIndexOf('.');
            baseName = idx !== -1 ? currentDocumentName.substring(0, idx) : currentDocumentName;
            baseName = baseName.replace(/[^a-zA-Z0-9_\-]/g, '_').substring(0, 50);
        }
        
        const fullHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${currentDocumentName}</title>
<style>
body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #0f172a; }
pre { background: #f1f5f9; padding: 16px; border-radius: 6px; overflow-x: auto; }
code { font-family: monospace; font-size: 0.9em; background: #f1f5f9; padding: 2px 4px; border-radius: 4px; color: #b91c1c; }
blockquote { border-left: 4px solid #2563eb; padding-left: 16px; color: #475569; margin: 20px 0; font-style: italic; }
table { width: 100%; border-collapse: collapse; margin: 20px 0; }
th, td { border: 1px solid #e2e8f0; padding: 8px 12px; text-align: left; }
th { background: #f8fafc; }
</style>
</head>
<body>
${htmlContent}
</body>
</html>`;

        const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${baseName}.html`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast('success', `Downloaded ${baseName}.html`);
    }
});

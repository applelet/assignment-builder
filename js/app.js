// ================================================================
// SECTION 1: CONSTANTS & CONFIGURATION
// ================================================================
const ALL_FONTS = [
    "'Roboto', sans-serif",
    "'Open Sans', sans-serif",
    "'Lato', sans-serif",
    "'Montserrat', sans-serif",
    "'Poppins', sans-serif",
    "'Source Sans 3', sans-serif",
    "'Nunito', sans-serif",
    "'Raleway', sans-serif",
    "'Oswald', sans-serif",
    "'Ubuntu', sans-serif",
    "'Inter', sans-serif",
    "'Noto Sans', sans-serif",
    "'Work Sans', sans-serif",
    "'Playfair Display', serif",
    "'Merriweather', serif",
    "'PT Serif', serif",
    "'Libre Baskerville', serif",
    "'Crimson Text', serif"
];

const FONT_NAMES = [
    "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins",
    "Source Sans 3", "Nunito", "Raleway", "Oswald", "Ubuntu",
    "Inter", "Noto Sans", "Work Sans", "Playfair Display",
    "Merriweather", "PT Serif", "Libre Baskerville", "Crimson Text"
];

const CODE_FONTS = [
    "'Google Sans Code', monospace",
    "'Courier New', monospace",
    "'Consolas', monospace",
    "'Monaco', monospace",
    "'Menlo', monospace",
    "'Roboto Mono', monospace"
];

const CODE_FONT_NAMES = [
    "Google Sans Code", "Courier New", "Consolas", "Monaco", "Menlo", "Roboto Mono"
];

const DEFAULT_MARKDOWN = `# Assignment 1
---

### QUESTION
Design a clean black & white printable layout with 8mm/8mm/8mm/10mm margins. Use Montserrat, Crimson Text, and Source Code Pro. Create a responsive card component that displays assignment content.

### SOURCE CODE
\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Assignment 1</title>
  <style>
    /* internal CSS */
    .card {
      border: 1px solid black;
      padding: 12pt;
      max-width: 100%;
    }
    .container {
      padding: 8mm 8mm 10mm 8mm;
    }
    @media print {
      .image-panel { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="card">
    <header>Assignment</header>
    <section>......Text......</section>
  </div>
</body>
</html>
\`\`\`

### PREVIEW
---Img---

### DISCUSSION
The layout uses a clean black-and-white design with careful margin control for print. Source code is formatted for readability, and preview images retain their aspect ratio and never break across pages.

Multiple screenshots can be stacked under PREVIEW; each is protected with page-break-inside: avoid.

***`;

const STORAGE_KEY = 'assignmentAppData';
const MAX_UNDO_STEPS = 50;

// ================================================================
// SECTION 2: GLOBAL STATE
// ================================================================
let currentMarkdown = DEFAULT_MARKDOWN;
let editMode = false;
let currentContext = 'none';
let toolbarZoom = 1.0;
let lastFocusedElement = null;
let selectedBlockElement = null;
let lastEditorRange = null;
let focusedSectionType = null;
let undoStack = [];
let redoStack = [];
let isUndoRedo = false;

// Side-by-side / Terminal mode
let sideBySideMode = false;
let codeTerminalSplit = 68; // % width for code pane

// Gap values
let currentGapMode = 'section';
let gapValues = {
    section: 12,
    heading: 0,
    paragraph: 2
};


// ================================================================
// SECTION 3: PAGE BREAK – INSERT / REMOVE
// ================================================================
function addPageBreakRemoveButton(wrapper) {
    if (!wrapper || wrapper.querySelector('.remove-page-break')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'remove-page-break';
    button.textContent = '× Remove page break';
    button.title = 'Remove this page break';
    button.setAttribute('contenteditable', 'false');
    wrapper.appendChild(button);
}

function removePageBreak(button) {
    const wrapper = button.closest('.page-break-wrapper');
    if (!wrapper) return;
    wrapper.remove();
    saveState();
    saveAppData();
    const status = document.getElementById('editStatus');
    if (status) {
        status.textContent = 'Page break removed';
        setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
    }
}

function insertPageBreak() {
    if (!editMode) {
        alert('Please enable Edit mode first (Ctrl+E)');
        return;
    }
    
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const container = range.commonAncestorContainer;
        let editableEl = null;
        if (container.nodeType === Node.TEXT_NODE) {
            editableEl = container.parentElement.closest('[contenteditable="true"]');
        } else if (container.nodeType === Node.ELEMENT_NODE) {
            editableEl = container.closest('[contenteditable="true"]');
        }
        
        if (editableEl) {
            const pageBreakHTML = `<div class="page-break-wrapper" contenteditable="true">
                        <div class="page-break-indicator"><span>⛔ PAGE BREAK ⛔</span></div>
                        <div class="page-break-spacer"></div>
                        <button type="button" class="remove-page-break" contenteditable="false" title="Remove this page break">× Remove page break</button>
                    </div>`;
            
            const fragment = range.createContextualFragment(pageBreakHTML);
            const insertedWrapper = fragment.firstElementChild;
            range.insertNode(fragment);
            range.setStartAfter(fragment);
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
            
            // Persist the actual DOM immediately so the break survives reload.
            if (insertedWrapper) insertedWrapper.setAttribute('contenteditable', 'false');
            saveState();
            saveAppData();
            const status = document.getElementById('editStatus');
            status.textContent = '⛔ Page break inserted!';
            setTimeout(() => {
                status.textContent = editMode ? 'Edit ON' : 'View';
            }, 1500);
            return;
        }
    }
    
    // Fallback: append at the end
    const page = document.getElementById('pageContent');
    const wrapper = document.createElement('div');
    wrapper.className = 'page-break-wrapper';
    wrapper.setAttribute('contenteditable', 'false');
    
    const indicator = document.createElement('div');
    indicator.className = 'page-break-indicator';
    const span = document.createElement('span');
    span.textContent = '⛔ PAGE BREAK ⛔';
    indicator.appendChild(span);
    wrapper.appendChild(indicator);
    
    const spacer = document.createElement('div');
    spacer.className = 'page-break-spacer';
    wrapper.appendChild(spacer);
    addPageBreakRemoveButton(wrapper);
    
    page.appendChild(wrapper);
    saveState();
    saveAppData();
    
    const status = document.getElementById('editStatus');
    status.textContent = '⛔ Page break inserted at end!';
    setTimeout(() => {
        status.textContent = editMode ? 'Edit ON' : 'View';
    }, 1500);
}

// ================================================================
// SECTION 4: SETTINGS & STORAGE
// ================================================================
function getSettingsObject() {
    return {
        headingFont: document.getElementById('headingFont')?.value || "'Montserrat', sans-serif",
        bodyFont: document.getElementById('bodyFont')?.value || "'Merriweather', serif",
        codeFont: document.getElementById('codeFont')?.value || "'Google Sans Code', monospace",
        overallSize: document.getElementById('overallSize')?.value || "11",
        headSize: document.getElementById('headSize')?.value || "15.5",
        bodySize: document.getElementById('bodySize')?.value || "11",
        codeSize: document.getElementById('codeSize')?.value || "11",
        codeTabSize: codeTabSize,
        specificSize: document.getElementById('specificSize')?.value || "11",
        ioInputSize: document.getElementById('ioInputSize')?.value || "10.5",
        ioOutputSize: document.getElementById('ioOutputSize')?.value || "10.5",
        ioInputFont: document.getElementById('ioInputFont')?.value || "'Fira Code', monospace",
        ioOutputFont: document.getElementById('ioOutputFont')?.value || "'Roboto', sans-serif",
        marginTop: document.getElementById('marginTop')?.value || "12",
        marginRight: document.getElementById('marginRight')?.value || "14",
        marginBottom: document.getElementById('marginBottom')?.value || "12",
        marginLeft: document.getElementById('marginLeft')?.value || "14",
        gapSection: gapValues.section || 12,
        gapHeading: gapValues.heading || 0,
        gapParagraph: gapValues.paragraph || 2,
        gapMode: currentGapMode || 'section',
        preserve: document.getElementById('preserveFormat')?.checked !== false,
        wrapCode: document.getElementById('wrapCode')?.checked !== false,
        wrapBody: document.getElementById('wrapBody')?.checked || false,
        sideBySideMode: sideBySideMode || false,
        codeTerminalSplit: codeTerminalSplit || 68
    };
}


function saveAppData() {
    try {
        const pageContent = document.getElementById('pageContent').innerHTML;
        const data = {
            content: pageContent,
            markdown: currentMarkdown,
            settings: getSettingsObject(),
            undoStack: undoStack,
            redoStack: redoStack,
            timestamp: Date.now()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        console.log('💾 App data saved');
    } catch (e) {
        console.warn('Failed to save app data:', e);
    }
}

function loadAppData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const data = JSON.parse(saved);
            console.log('📂 App data loaded from:', new Date(data.timestamp).toLocaleString());
            
            if (data.content) {
                document.getElementById('pageContent').innerHTML = data.content;
                
                undoStack = Array.isArray(data.undoStack) ?
                    data.undoStack : [data.content];
                
                redoStack = Array.isArray(data.redoStack) ?
                    data.redoStack : [];
            }
            
            if (data.markdown) {
                currentMarkdown = data.markdown;
            }
            
            if (data.settings) {
                applySettings(data.settings);
            }
            
            return true;
        }
    } catch (e) {
        console.warn('Failed to load app data:', e);
    }
    return false;
}

function applySettings(settings) {
    try {
        if (settings.headingFont) {
            document.getElementById('headingFont').value = settings.headingFont;
            changeHeadingFont(settings.headingFont);
        }
        if (settings.bodyFont) {
            document.getElementById('bodyFont').value = settings.bodyFont;
            changeBodyFont(settings.bodyFont);
        }
        if (settings.codeFont) {
            document.getElementById('codeFont').value = settings.codeFont;
            changeCodeFont(settings.codeFont);
        }
        if (settings.overallSize) {
            document.getElementById('overallSize').value = settings.overallSize;
            changeOverallSize(settings.overallSize);
        }
        if (settings.headSize) {
            document.getElementById('headSize').value = settings.headSize;
            changeHeadSize(settings.headSize);
        }
        if (settings.bodySize) {
            document.getElementById('bodySize').value = settings.bodySize;
            changeBodySize(settings.bodySize);
        }
        if (settings.codeSize) {
            document.getElementById('codeSize').value = settings.codeSize;
            changeCodeSize(settings.codeSize);
        }
        if (settings.specificSize) {
            document.getElementById('specificSize').value = settings.specificSize;
        }
        if (settings.ioInputSize) {
            document.getElementById('ioInputSize').value = settings.ioInputSize;
            changeIOInputSize(settings.ioInputSize);
        }
        if (settings.ioOutputSize) {
            document.getElementById('ioOutputSize').value = settings.ioOutputSize;
            changeIOOutputSize(settings.ioOutputSize);
        }
        if (settings.ioInputFont) {
            document.getElementById('ioInputFont').value = settings.ioInputFont;
            changeIOInputFont(settings.ioInputFont);
        }
        if (settings.ioOutputFont) {
            document.getElementById('ioOutputFont').value = settings.ioOutputFont;
            changeIOOutputFont(settings.ioOutputFont);
        }
        if (settings.marginTop) {
            document.getElementById('marginTop').value = settings.marginTop;
            document.getElementById('marginRight').value = settings.marginRight || 14;
            document.getElementById('marginBottom').value = settings.marginBottom || 12;
            document.getElementById('marginLeft').value = settings.marginLeft || 14;
            updatePageMargins();
        }
        if (settings.gapSection !== undefined) {
            gapValues.section = parseInt(settings.gapSection) || 12;
        }
        if (settings.gapHeading !== undefined) {
            gapValues.heading = parseInt(settings.gapHeading) || 0;
        }
        if (settings.gapParagraph !== undefined) {
            gapValues.paragraph = parseInt(settings.gapParagraph) || 2;
        }
        if (settings.gapMode !== undefined) {
            currentGapMode = settings.gapMode;
        }
        if (settings.preserve !== undefined) {
            document.getElementById('preserveFormat').checked = settings.preserve;
            togglePreserveFormat();
        }
        if (settings.wrapCode !== undefined) {
            document.getElementById('wrapCode').checked = settings.wrapCode;
            toggleCodeWrap();
        }
        if (settings.wrapBody !== undefined) {
            document.getElementById('wrapBody').checked = settings.wrapBody;
            toggleBodyWrap();
        }
        if (settings.sideBySideMode !== undefined) {
            sideBySideMode = !!settings.sideBySideMode;
            const btn = document.getElementById('btnSideBySide');
            if (btn) {
                if (sideBySideMode) {
                    btn.textContent = 'Classic Mode';
                    btn.style.background = '#2e7d32';
                } else {
                    btn.textContent = 'Side-by-Side';
                    btn.style.background = '#6a1b9a';
                }
            }
        }
        if (settings.codeTerminalSplit !== undefined) {
            codeTerminalSplit = parseInt(settings.codeTerminalSplit) || 68;
        }
        if (settings.codeTabSize !== undefined) {
            const size = Number(settings.codeTabSize);
            
            document.getElementById('codeTabSize').value = size;
            applyCodeTabSize(size);
        }
        
        setTimeout(function() {
            initGaps();
        }, 100);
        
    } catch (e) {
        console.warn('Failed to apply settings:', e);
    }
}


// ================================================================
// SECTION 5: UNDO / REDO
// ================================================================
function saveState() {
    if (isUndoRedo) return;
    const page = document.getElementById('pageContent');
    const state = page.innerHTML;
    if (undoStack.length > 0 && undoStack[undoStack.length - 1] === state) return;
    undoStack.push(state);
    if (undoStack.length > MAX_UNDO_STEPS) undoStack.shift();
    redoStack = [];
    saveAppData();
}

function undoAction() {
    if (undoStack.length <= 1) {
        alert('Nothing to undo');
        return;
    }
    isUndoRedo = true;
    const currentState = document.getElementById('pageContent').innerHTML;
    redoStack.push(currentState);
    undoStack.pop();
    const previousState = undoStack[undoStack.length - 1];
    document.getElementById('pageContent').innerHTML = previousState;
    refreshAllLineNumbers();
    isUndoRedo = false;
    applyAllStyles();
    saveAppData();
    const status = document.getElementById('editStatus');
    status.textContent = '↩️ Undo';
    setTimeout(() => {
        status.textContent = editMode ? 'Edit ON' : 'View';
    }, 1500);
}

function redoAction() {
    if (redoStack.length === 0) {
        alert('Nothing to redo');
        return;
    }
    isUndoRedo = true;
    const state = redoStack.pop();
    const currentState = document.getElementById('pageContent').innerHTML;
    undoStack.push(currentState);
    document.getElementById('pageContent').innerHTML = state;
    refreshAllLineNumbers();
    isUndoRedo = false;
    applyAllStyles();
    saveAppData();
    const status = document.getElementById('editStatus');
    status.textContent = '↪️ Redo';
    setTimeout(() => {
        status.textContent = editMode ? 'Edit ON' : 'View';
    }, 1500);
}

// ================================================================
// SECTION 6: FONT SELECTORS
// ================================================================
function populateFontSelectors() {
    const selectors = ['headingFont', 'bodyFont'];
    selectors.forEach(selectorId => {
        const select = document.getElementById(selectorId);
        if (!select) return;
        select.innerHTML = '';
        for (let i = 0; i < ALL_FONTS.length; i++) {
            const option = document.createElement('option');
            option.value = ALL_FONTS[i];
            option.textContent = FONT_NAMES[i];
            select.appendChild(option);
        }
        let defaultFont = "'Merriweather', serif";
        if (selectorId === 'headingFont') defaultFont = "'Montserrat', sans-serif";
        select.value = defaultFont;
    });
    
    const codeSelect = document.getElementById('codeFont');
    if (codeSelect) {
        codeSelect.innerHTML = '';
        for (let i = 0; i < CODE_FONTS.length; i++) {
            const option = document.createElement('option');
            option.value = CODE_FONTS[i];
            option.textContent = CODE_FONT_NAMES[i];
            codeSelect.appendChild(option);
        }
        codeSelect.value = "'Google Sans Code', monospace";
    }
}

// ================================================================
// SECTION 7: MARKDOWN PARSER (CLEAN, NO AUTO PAGE BREAKS)
// ================================================================
function parseMarkdown(md) {
    const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
    const sections = {};
    const sectionTitles = {};
    const sectionOrder = [];
    let currentSection = null;
    let currentContent = [];
    let title = 'Assignment';
    let titleFound = false;
    let pendingPageBreak = false;
    const pageBreakBeforeSections = [];

    const aliases = {
        'question': 'question',
        'problem statement': 'question',
        'problem': 'question',
        'algorithm': 'algorithm',
        'source code': 'source_code',
        'source': 'source_code',
        'code': 'source_code',
        'preview': 'preview',
        'website output': 'preview',
        'result output': 'result_output',
        'sample output': 'result_output',
        'output': 'result_output',
        'input/output': 'input_output',
        'input output': 'input_output',
        'discussion': 'discussion'
    };

    const cleanHeading = value => value.trim().replace(/:$/, '').replace(/\s+/g, ' ').toLowerCase();
    const slugify = value => value.toLowerCase().trim()
        .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'section';

    function saveCurrent() {
        if (!currentSection) return;
        const value = currentContent.join('\n').replace(/^\n+|\n+$/g, '');
        if (Object.prototype.hasOwnProperty.call(sections, currentSection) && value) {
            sections[currentSection] += '\n\n' + value;
        } else if (!Object.prototype.hasOwnProperty.call(sections, currentSection)) {
            sections[currentSection] = value;
        }
        if (!sectionOrder.includes(currentSection)) sectionOrder.push(currentSection);
        currentContent = [];
    }

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();
        if (!trimmed) {
            if (currentSection) currentContent.push('');
            continue;
        }

        if (/^<page-break>$/i.test(trimmed)) {
            pendingPageBreak = true;
            continue;
        }
        if (/^(---+|\*\*\*+|___+)\s*$/.test(trimmed) && currentSection !== 'result_output') continue;

        const heading = line.match(/^\s*(#{1,6})\s+(.+?)\s*#*\s*$/);
        if (heading) {
            const level = heading[1].length;
            const headingText = heading[2].trim();
            const normalized = cleanHeading(headingText);
            const mapped = aliases[normalized];

            // Only the first H1 is the document title. Later H1s may be real sections.
            if (level === 1 && !titleFound) {
                title = headingText;
                titleFound = true;
                continue;
            }

            // Headings such as "Algorithm : Array_Operations" and "FUNCTION: ..."
            // are nested content inside the Algorithm section, not separate sections.
            const isAlgorithmSubheading = currentSection === 'algorithm' &&
                (/^function\s*:/i.test(headingText) || /^algorithm\s*:/i.test(headingText));
            if (isAlgorithmSubheading) {
                currentContent.push(line);
                continue;
            }

            if (mapped) {
                saveCurrent();
                currentSection = mapped;
                sectionTitles[mapped] = ({
                    question: 'QUESTION', algorithm: 'ALGORITHM', source_code: 'SOURCE CODE',
                    preview: 'PREVIEW', result_output: 'RESULT OUTPUT',
                    input_output: 'INPUT / OUTPUT', discussion: 'DISCUSSION'
                })[mapped];
                if (pendingPageBreak) {
                    pageBreakBeforeSections.push(currentSection);
                    pendingPageBreak = false;
                }
                continue;
            }

            // Preserve ordinary nested headings within algorithm text. Other unknown
            // headings become custom sections instead of being silently discarded.
            if (currentSection === 'algorithm' && level >= 3) {
                currentContent.push(line);
                continue;
            }

            // A later H1 or an unrecognized H2/H3 starts a custom section.
            saveCurrent();
            currentSection = slugify(headingText);
            sectionTitles[currentSection] = headingText;
            if (pendingPageBreak) {
                pageBreakBeforeSections.push(currentSection);
                pendingPageBreak = false;
            }
            continue;
        }

        if (currentSection) currentContent.push(line);
    }

    saveCurrent();
    return { title, sections, sectionTitles, sectionOrder, pageBreakBeforeSections };
}

// ================================================================
// SECTION 8: HTML / CSS CODE FORMATTER (inline + internal)
// ================================================================
function formatCCode(code) { // keep name for compatibility with existing toolbar call
    return formatHTMLCode(code);
}

function formatHTMLCode(code) {
    // Simple but effective HTML + CSS indenter
    // Handles tags, self-closing, and basic CSS blocks inside <style>
    const lines = code.replace(/\r\n/g, '\n').split('\n');
    let result = [];
    let indentLevel = 0;
    const indentSize = 2;
    let inStyle = false;
    let inScript = false;
    
    for (let raw of lines) {
        let line = raw.replace(/\t/g, '  ');
        const trimmed = line.trim();
        if (!trimmed) {
            result.push('');
            continue;
        }
        
        // Detect style / script blocks
        if (trimmed.match(/<style[\s>]/i)) inStyle = true;
        if (trimmed.match(/<\/style>/i)) inStyle = false;
        if (trimmed.match(/<script[\s>]/i)) inScript = true;
        if (trimmed.match(/<\/script>/i)) inScript = false;
        
        // Closing tags or CSS closing brace reduce indent first
        if (trimmed.startsWith('</') || trimmed === '}' || trimmed.startsWith('}')) {
            indentLevel = Math.max(0, indentLevel - 1);
        }
        
        const indent = ' '.repeat(indentLevel * indentSize);
        result.push(indent + trimmed);
        
        // Opening tags (not self-closing) or CSS opening brace increase indent
        const isOpeningTag = trimmed.match(/^<[^/!][^>]*>$/) && !trimmed.endsWith('/>') && !trimmed.match(/^<(img|br|hr|input|meta|link|area|base|col|embed|source|track|wbr)\b/i);
        const isCssOpen = (inStyle || inScript) && trimmed.endsWith('{') && !trimmed.startsWith('}');
        if (isOpeningTag || isCssOpen) {
            indentLevel++;
        }
    }
    return result.join('\n');
}

// ================================================================
// SECTION 9: ALGORITHM FORMATTER
// ================================================================
function formatAlgorithmText(text) {
    const lines = text.split('\n').filter(line => line.trim());
    let result = [];
    let indentLevel = 0;
    for (let line of lines) {
        const trimmed = line.trim();
        if (trimmed.match(/^(Step\s+\d+|Step\s+\[|\d+\.)/i)) {
            indentLevel = 0;
        } else if (trimmed.startsWith('Step')) {
            indentLevel = 1;
        }
        const indent = ' '.repeat(indentLevel * 2);
        result.push(indent + trimmed);
        if (trimmed.endsWith(':') || trimmed.includes('then') || trimmed.includes('→')) {
            indentLevel = 1;
        }
    }
    return result.join('\n');
}

function normalizeFencedCodeContent(code) {
    return String(code || '').replace(/^\r?\n/, '').replace(/\r?\n$/, '');
}

function stripOuterCodeFence(content) {
    const text = String(content || '').replace(/\r\n?/g, '\n');
    const match = text.match(/^\s*```[^\n]*\n([\s\S]*?)\n```\s*$/);
    return match ? match[1] : text.replace(/^\s*```[^\n]*\n?/, '').replace(/\n?```\s*$/, '');
}

// ================================================================
// SECTION 10: RENDER ENGINE (CLEAN, NO AUTO PAGE BREAKS)
// ================================================================
function renderAssignment(markdown) {
    const parsed = parseMarkdown(markdown);
    const { title, sections, sectionTitles = {}, sectionOrder: parsedOrder = [], pageBreakBeforeSections } = parsed;
    const page = document.getElementById('pageContent');
    
    page.innerHTML = '';
    
    // Title
    const titleDiv = document.createElement('div');
    titleDiv.className = 'header';
    titleDiv.setAttribute('contenteditable', 'false');
    titleDiv.setAttribute('data-field', 'title');
    titleDiv.textContent = title || 'Assignment';
    page.appendChild(titleDiv);
    
    const divider = document.createElement('hr');
    divider.className = 'divider';
    page.appendChild(divider);
    
    // Apply side-by-side class to page
    if (sideBySideMode) {
        page.classList.add('side-by-side-active');
    } else {
        page.classList.remove('side-by-side-active');
    }
    
    // New section order for Web Dev assignments
    // Keep legacy aliases and preserve every imported section in document order.
    if (sections['problem_statement'] && !sections['question']) sections['question'] = sections['problem_statement'];
    if (sections['input/output'] && !sections['input_output']) sections['input_output'] = sections['input/output'];
    const preferredOrder = ['question', 'algorithm', 'source_code', 'input_output', 'result_output', 'preview', 'discussion'];
    const sectionOrder = [...preferredOrder.filter(name => Object.prototype.hasOwnProperty.call(sections, name)),
        ...parsedOrder.filter(name => Object.prototype.hasOwnProperty.call(sections, name) && !preferredOrder.includes(name)),
        ...Object.keys(sections).filter(name => !preferredOrder.includes(name) && !parsedOrder.includes(name))];
    let sideBySideRendered = false;
    
    sectionOrder.forEach(sectionName => {
        const content = sections[sectionName];
        if (!content) return;
        
        // Side-by-side is less relevant now (no terminal). Skip the old I/O path.
        if (sideBySideMode && sectionName === 'source_code' && sections['input_output']) {
            // Insert page break if marked for source
            if (pageBreakBeforeSections.includes(sectionName)) {
                const wrapper = document.createElement('div');
                wrapper.className = 'page-break-wrapper';
                wrapper.setAttribute('contenteditable', 'false');
                const indicator = document.createElement('div');
                indicator.className = 'page-break-indicator';
                const span = document.createElement('span');
                span.textContent = '⛔ PAGE BREAK ⛔';
                indicator.appendChild(span);
                wrapper.appendChild(indicator);
                const spacer = document.createElement('div');
                spacer.className = 'page-break-spacer';
                wrapper.appendChild(spacer);
                addPageBreakRemoveButton(wrapper);
                page.appendChild(wrapper);
            }
            
            // Combined title
            const titleEl = document.createElement('div');
            titleEl.className = 'section-title';
            titleEl.setAttribute('contenteditable', 'false');
            titleEl.setAttribute('data-field', 'heading-source_code');
            titleEl.textContent = 'SOURCE CODE';
            page.appendChild(titleEl);
            
            const codeMatch = content.match(/```(\w*)\n([\s\S]*?)```/);
            const codeContent = codeMatch ? normalizeFencedCodeContent(codeMatch[2]) : content;
            const ioContent = sections['input_output'];
            
            const combined = createSideBySideBlock(codeContent, ioContent);
            page.appendChild(combined);
            sideBySideRendered = true;
            return; // skip normal source handling
        }
        
        // Skip classic input/output section when side-by-side already rendered it
        if (sideBySideMode && sectionName === 'input_output' && sideBySideRendered) {
            return;
        }
        
        // Insert page break if this section is marked
        if (pageBreakBeforeSections.includes(sectionName)) {
            const wrapper = document.createElement('div');
            wrapper.className = 'page-break-wrapper';
            wrapper.setAttribute('contenteditable', 'false');
            
            const indicator = document.createElement('div');
            indicator.className = 'page-break-indicator';
            const span = document.createElement('span');
            span.textContent = '⛔ PAGE BREAK ⛔';
            indicator.appendChild(span);
            wrapper.appendChild(indicator);
            
            const spacer = document.createElement('div');
            spacer.className = 'page-break-spacer';
            wrapper.appendChild(spacer);
            addPageBreakRemoveButton(wrapper);
            
            page.appendChild(wrapper);
        }
        
        // Section title
        let titleText = '';
        switch (sectionName) {
            case 'question':
            case 'problem_statement':
                titleText = 'QUESTION';
                break;
            case 'source_code':
                titleText = 'SOURCE CODE';
                break;
            case 'preview':
                titleText = 'PREVIEW';
                break;
            case 'algorithm':
                titleText = 'ALGORITHM';
                break;
            case 'input_output':
                titleText = 'INPUT / OUTPUT';
                break;
            case 'result_output':
                titleText = 'RESULT OUTPUT';
                break;
            case 'discussion':
                titleText = 'DISCUSSION';
                break;
            default:
                titleText = sectionTitles[sectionName] || sectionName.replace(/_/g, ' ').toUpperCase();
                break;
        }
        const titleEl = document.createElement('div');
        titleEl.className = 'section-title';
        titleEl.setAttribute('contenteditable', 'false');
        titleEl.setAttribute('data-field', `heading-${sectionName}`);
        // Mark classic sections so CSS can hide them if needed
        if (sectionName === 'source_code') titleEl.classList.add('classic-source-section');
        if (sectionName === 'input_output') titleEl.classList.add('classic-io-section');
        titleEl.textContent = titleText;
        page.appendChild(titleEl);
        
        // Section content
        switch (sectionName) {
            case 'question':
            case 'problem_statement': {
                const el = document.createElement('div');
                el.className = 'problem-statement';
                el.setAttribute('contenteditable', 'false');
                el.setAttribute('data-field', 'problem');
                el.appendChild(buildMarkdownFragment(content));
                page.appendChild(el);
                break;
            }
            case 'algorithm': {
                const el = document.createElement('div');
                el.className = 'algorithm';
                el.setAttribute('contenteditable', 'false');
                el.setAttribute('data-field', 'algorithm');
                el.appendChild(buildMarkdownFragment(content));
                page.appendChild(el);
                break;
            }
            case 'result_output':
            case 'input_output': {
                const terminal = document.createElement('div');
                terminal.className = 'terminal-container';
                const terminalHeader = document.createElement('div');
                terminalHeader.className = 'terminal-header';
                terminalHeader.textContent = sectionName === 'result_output' ? 'RESULT OUTPUT' : 'INPUT / OUTPUT';
                const terminalContent = document.createElement('div');
                terminalContent.className = 'terminal-content';
                terminalContent.setAttribute('contenteditable', 'false');
                terminalContent.setAttribute('data-field', sectionName === 'result_output' ? 'result-output' : 'terminal');
                terminalContent.textContent = stripOuterCodeFence(content);
                terminal.append(terminalHeader, terminalContent);
                page.appendChild(terminal);
                break;
            }
            case 'source_code': {
                // Classic full-width code (HTML/CSS)
                const codeMatch = content.match(/```(\w*)\n([\s\S]*?)```/);
                const codeContent = codeMatch ? normalizeFencedCodeContent(codeMatch[2]) : content;
                
                const codeContainer = document.createElement('div');
                codeContainer.className = 'code-container classic-source-section';
                
                const codeHeader = document.createElement('div');
                codeHeader.className = 'code-header';
                const sourceLanguage = codeMatch && codeMatch[1] ? codeMatch[1].toUpperCase() : '';
                codeHeader.innerHTML = `<span>${sourceLanguage ? sourceLanguage + ' ' : ''}Source Code</span>`;
                codeContainer.appendChild(codeHeader);
                
                const codeBlock = document.createElement('div');
                codeBlock.className = 'code-block';
                
                const lineNumbers = document.createElement('div');
                lineNumbers.className = 'line-numbers';
                codeBlock.appendChild(lineNumbers);
                
                const codeEl = document.createElement('div');
                codeEl.className = 'code-content';
                codeEl.setAttribute('contenteditable', 'false');
                codeEl.setAttribute('data-field', 'source');
                codeEl.setAttribute('spellcheck', 'false');
                codeEl.textContent = codeContent;
                codeBlock.appendChild(codeEl);
                
                codeContainer.appendChild(codeBlock);
                page.appendChild(codeContainer);
                
                setTimeout(() => updateLineNumbersFor(codeEl), 10);
                break;
            }
            case 'preview': {
                // Multi-image PREVIEW section
                // Supports:
                //   ![alt](data:image/... or url)
                //   ---Img---   (placeholder box)
                //   raw data:image/... lines
                // Images are stacked, keep aspect ratio, never break across pages
                
                const previewWrapper = document.createElement('div');
                previewWrapper.className = 'preview-section';
                previewWrapper.setAttribute('data-field', 'preview');
                previewWrapper.style.display = 'flex';
                previewWrapper.style.flexDirection = 'column';
                previewWrapper.style.gap = '12pt';
                previewWrapper.style.margin = '4pt 0 8pt 0';
                
                // Extract all markdown images and ---Img--- markers
                const imgRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
                const lines = content.split('\n');
                let foundAny = false;
                let match;
                
                // First pass: markdown images
                const images = [];
                while ((match = imgRegex.exec(content)) !== null) {
                    images.push({ alt: match[1] || 'Preview', src: match[2].trim() });
                }
                
                // Also support standalone data: URLs or ---Img---
                lines.forEach(line => {
                    const t = line.trim();
                    if (t === '---Img---' || t.toLowerCase() === '---img---') {
                        images.push({ alt: 'Placeholder', src: null });
                    } else if (t.startsWith('data:image/') && !images.some(i => i.src === t)) {
                        images.push({ alt: 'Screenshot', src: t });
                    }
                });
                
                if (images.length === 0) {
                    // Fallback placeholder
                    images.push({ alt: 'Website preview', src: null });
                }
                
                images.forEach((img, idx) => {
                    const panel = document.createElement('div');
                    panel.className = 'image-panel';
                    panel.style.border = '1px solid #333';
                    panel.style.background = '#fff';
                    panel.style.pageBreakInside = 'avoid';
                    panel.style.breakInside = 'avoid';
                    panel.style.display = 'flex';
                    panel.style.flexDirection = 'column';
                    
                    const header = document.createElement('div');
                    header.className = 'code-header';
                    header.style.background = '#ececec';
                    header.style.padding = '3px 9px';
                    header.style.fontSize = '8.5pt';
                    header.style.borderBottom = '1px solid #ccc';
                    header.innerHTML = `<span>Website Output ${images.length > 1 ? (idx + 1) : ''}</span>`;
                    panel.appendChild(header);
                    
                    const body = document.createElement('div');
                    body.style.padding = '10pt';
                    body.style.display = 'flex';
                    body.style.justifyContent = 'center';
                    body.style.alignItems = 'center';
                    body.style.pageBreakInside = 'avoid';
                    body.style.breakInside = 'avoid';
                    
                    const wrapper = document.createElement('div');
                    wrapper.className = 'website-image-wrapper';
                    wrapper.style.border = '1px solid #ccc';
                    wrapper.style.padding = '6pt';
                    wrapper.style.maxWidth = '100%';
                    wrapper.style.pageBreakInside = 'avoid';
                    wrapper.style.breakInside = 'avoid';
                    wrapper.style.background = '#fff';
                    
                    if (img.src) {
                        const imageEl = document.createElement('img');
                        imageEl.src = img.src;
                        imageEl.alt = img.alt;
                        imageEl.style.display = 'block';
                        imageEl.style.maxWidth = '100%';
                        imageEl.style.height = 'auto';
                        imageEl.style.objectFit = 'contain';
                        imageEl.style.pageBreakInside = 'avoid';
                        imageEl.style.breakInside = 'avoid';
                        wrapper.appendChild(imageEl);
                    } else {
                        // Placeholder box
                        const ph = document.createElement('div');
                        ph.style.width = '100%';
                        ph.style.minHeight = '120px';
                        ph.style.background = '#f5f5f5';
                        ph.style.display = 'flex';
                        ph.style.alignItems = 'center';
                        ph.style.justifyContent = 'center';
                        ph.style.color = '#666';
                        ph.style.fontFamily = 'Merriweather, serif';
                        ph.style.fontSize = '11pt';
                        ph.style.fontStyle = 'italic';
                        ph.textContent = img.alt || 'Insert screenshot here (paste base64 or use markdown image)';
                        ph.setAttribute('contenteditable', 'true');
                        wrapper.appendChild(ph);
                    }
                    
                    body.appendChild(wrapper);
                    panel.appendChild(body);
                    previewWrapper.appendChild(panel);
                    foundAny = true;
                });
                
                page.appendChild(previewWrapper);
                break;
            }
            case 'discussion': {
                const discEl = document.createElement('div');
                discEl.className = 'discussion';
                discEl.setAttribute('contenteditable', 'false');
                discEl.setAttribute('data-field', 'discussion');
                discEl.appendChild(buildMarkdownFragment(content));
                page.appendChild(discEl);
                break;
            }
            default: {
                const custom = document.createElement('div');
                custom.className = 'ab-imported-section';
                custom.setAttribute('data-field', sectionName);
                custom.appendChild(buildMarkdownFragment(content));
                page.appendChild(custom);
                break;
            }
        }
    });
    
    currentMarkdown = markdown;
    refreshAllLineNumbers();
    undoStack = [page.innerHTML];
    redoStack = [];
    applyAllStyles();
    setTimeout(function() {
        initGaps();
        applyIOStylesDirect();
        updatePrintGaps();
    }, 200);
}

// ========================================
// CODE TAB SIZE CONTROL
// ========================================

let codeTabSize = 2;

function applyCodeTabSize(value) {
    
    codeTabSize = [2, 4, 8].includes(Number(value)) ?
        Number(value) :
        2;
    
    document.querySelectorAll(
        '.code-content, .terminal-content'
    ).forEach(el => {
        el.style.tabSize = codeTabSize;
    });
}

// ================================================================
// SECTION 11: TABLE HELPERS
// ================================================================
function parseTableRow(row) {
    return row.trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map(cell => cell.trim())
        .filter(cell => cell && !cell.match(/^:?-+:?$/));
}

function updateLineNumbersFor(codeEl) {
    const block = codeEl.closest('.code-block');
    if (!block) return;
    const numbersEl = block.querySelector('.line-numbers');
    if (!numbersEl) return;

    const text = (codeEl.textContent || '').replace(/\r\n?/g, '\n');
    const lines = text.split('\n');
    const computed = window.getComputedStyle(codeEl);
    const lineHeightPx = parseFloat(computed.lineHeight) || (parseFloat(computed.fontSize) * 1.35) || 18;
    const paddingLeft = parseFloat(computed.paddingLeft) || 0;
    const paddingRight = parseFloat(computed.paddingRight) || 0;
    const availableWidth = Math.max(20, codeEl.clientWidth - paddingLeft - paddingRight);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.font = computed.font;
    const charWidth = ctx ? (ctx.measureText('0').width || 8) : 8;
    const tabWidth = charWidth * (Number(codeEl.style.tabSize || codeTabSize) || 2);
    const wrapping = document.getElementById('wrapCode')?.checked || codeEl.closest('#pageContent')?.classList.contains('wrap-code');

    numbersEl.innerHTML = '';
    numbersEl.style.lineHeight = lineHeightPx + 'px';
    lines.forEach((line, index) => {
        let visualRows = 1;
        if (wrapping && line.length) {
            let width = 0;
            if (ctx) {
                for (const char of line) {
                    if (char === '\t') width += tabWidth - (width % tabWidth);
                    else width += ctx.measureText(char).width;
                }
            } else {
                width = line.length * charWidth;
            }
            visualRows = Math.max(1, Math.ceil(width / availableWidth));
        }
        const span = document.createElement('span');
        span.textContent = index + 1;
        span.style.display = 'block';
        span.style.height = (lineHeightPx * visualRows) + 'px';
        span.style.lineHeight = lineHeightPx + 'px';
        numbersEl.appendChild(span);
    });
}

// Line numbers are generated UI, so rebuild them after any HTML snapshot restore.
function refreshAllLineNumbers() {
    document.querySelectorAll('#pageContent .code-content').forEach(codeEl => {
        updateLineNumbersFor(codeEl);
        codeEl.style.tabSize = codeTabSize;
    });
}

// ================================================================
// SECTION 12: I/O TABLE STYLING
// ================================================================
function applyIOStylesDirect() {
    const inputFont = document.getElementById('ioInputFont')?.value || "'Fira Code', monospace";
    const outputFont = document.getElementById('ioOutputFont')?.value || "'Roboto', sans-serif";
    const inputSize = document.getElementById('ioInputSize')?.value || "10.5";
    const outputSize = document.getElementById('ioOutputSize')?.value || "10.5";
    
    document.querySelectorAll('.io-table .input-cell').forEach(cell => {
        cell.style.fontFamily = inputFont;
        cell.style.fontSize = inputSize + 'pt';
        cell.style.fontWeight = '500';
        cell.style.lineHeight = '1.0';
        cell.style.padding = '2px 6px';
    });
    document.querySelectorAll('.io-table .output-cell').forEach(cell => {
        cell.style.fontFamily = outputFont;
        cell.style.fontSize = outputSize + 'pt';
        cell.style.fontWeight = '500';
        cell.style.lineHeight = '1.0';
        cell.style.padding = '2px 6px';
    });
}

function changeIOInputSize(size) {
    const pt = parseFloat(size);
    document.querySelectorAll('.io-table .input-cell').forEach(el => el.style.fontSize = pt + 'pt');
    saveAppData();
}

function changeIOOutputSize(size) {
    const pt = parseFloat(size);
    document.querySelectorAll('.io-table .output-cell').forEach(el => el.style.fontSize = pt + 'pt');
    saveAppData();
}

function changeIOInputFont(font) {
    document.querySelectorAll('.io-table .input-cell').forEach(el => el.style.fontFamily = font);
    saveAppData();
}

function changeIOOutputFont(font) {
    document.querySelectorAll('.io-table .output-cell').forEach(el => el.style.fontFamily = font);
    saveAppData();
}

// ================================================================
// SECTION 13: TABLE OPERATIONS (unchanged)
// ================================================================
function getTable() {
    const el = getFocusedElement();
    if (!el) { alert('Please click inside the table first.'); return null; }
    const table = el.closest('.io-table');
    if (!table) { alert('Please click inside the table first.'); return null; }
    return table;
}

function addTableRow() {
    const table = getTable();
    if (!table) return;
    const tbody = table.querySelector('tbody');
    if (!tbody) return;
    const firstRow = tbody.querySelector('tr');
    if (!firstRow) return;
    const cells = firstRow.querySelectorAll('td:not(.col-actions)');
    const newRow = document.createElement('tr');
    cells.forEach((cell, index) => {
        const td = document.createElement('td');
        td.setAttribute('contenteditable', 'true');
        td.className = index === 0 ? 'io-input input-cell' : 'output-cell';
        td.textContent = 'New value';
        newRow.appendChild(td);
    });
    const delTd = document.createElement('td');
    delTd.className = 'col-actions';
    delTd.style.width = '30px';
    delTd.style.textAlign = 'center';
    delTd.style.background = '#f0f0f0';
    const delBtn = document.createElement('button');
    delBtn.className = 'row-delete-btn';
    delBtn.textContent = '×';
    delBtn.onmousedown = e => e.preventDefault();
    delBtn.onclick = function(e) {
        e.stopPropagation();
        if (confirm('Delete this row?')) {
            const row = this.closest('tr');
            if (row && row.parentElement.querySelectorAll('tr').length > 1) {
                row.remove();
                saveState();
            } else {
                alert('Cannot delete the last row.');
            }
        }
    };
    delTd.appendChild(delBtn);
    newRow.appendChild(delTd);
    tbody.appendChild(newRow);
    saveState();
    setTimeout(applyIOStylesDirect, 50);
    const status = document.getElementById('editStatus');
    status.textContent = 'Row added!';
    setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
}

function deleteTableRow() {
    const table = getTable();
    if (!table) return;
    const tbody = table.querySelector('tbody');
    if (!tbody) return;
    const rows = tbody.querySelectorAll('tr');
    if (rows.length <= 1) { alert('Cannot delete the last row.'); return; }
    const el = getFocusedElement();
    const row = el ? el.closest('tr') : null;
    if (row && row.parentElement === tbody) {
        if (confirm('Delete this row?')) {
            row.remove();
            saveState();
            const status = document.getElementById('editStatus');
            status.textContent = 'Row deleted!';
            setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
        }
    } else {
        alert('Please click inside a row first.');
    }
}

function addTableColumn() {
    const table = getTable();
    if (!table) return;
    const allRows = table.querySelectorAll('tr');
    const headerRow = allRows[0];
    if (headerRow) {
        const newTh = document.createElement('th');
        newTh.setAttribute('contenteditable', 'true');
        newTh.textContent = 'New Col';
        headerRow.appendChild(newTh);
    }
    for (let i = 1; i < allRows.length; i++) {
        const row = allRows[i];
        const newTd = document.createElement('td');
        newTd.setAttribute('contenteditable', 'true');
        newTd.className = 'output-cell';
        newTd.textContent = 'New value';
        const delCol = row.querySelector('.col-actions');
        if (delCol) row.insertBefore(newTd, delCol);
        else row.appendChild(newTd);
    }
    saveState();
    setTimeout(applyIOStylesDirect, 50);
    const status = document.getElementById('editStatus');
    status.textContent = 'Column added!';
    setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
}

function deleteTableColumn() {
    const table = getTable();
    if (!table) return;
    const allRows = table.querySelectorAll('tr');
    const firstRow = allRows[0];
    const headerCells = firstRow.querySelectorAll('th:not(.col-actions)');
    if (headerCells.length <= 1) { alert('Cannot delete the last column.'); return; }
    if (confirm('Delete the last column?')) {
        const lastTh = firstRow.querySelector('th:not(.col-actions):last-child');
        if (lastTh) lastTh.remove();
        for (let i = 1; i < allRows.length; i++) {
            const row = allRows[i];
            const cells = row.querySelectorAll('td:not(.col-actions)');
            if (cells.length > 0) {
                const lastTd = cells[cells.length - 1];
                if (lastTd) lastTd.remove();
            }
        }
        saveState();
        const status = document.getElementById('editStatus');
        status.textContent = 'Column deleted!';
        setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
    }
}

// ================================================================
// SECTION 14: GAP CONTROLS
// ================================================================
function setGapMode(mode) {
    currentGapMode = mode;
    const slider = document.getElementById('gapSlider');
    const label = document.getElementById('gapSliderLabel');
    const value = gapValues[mode] || 0;
    slider.value = value;
    label.textContent = value;
    slider.className = 'mode-' + mode;
    document.querySelectorAll('input[name="gapMode"]').forEach(r => r.checked = r.value === mode);
    updateGapFromSlider(value);
    saveAppData();
}

function updateGapFromSlider(value) {
    const gap = parseInt(value) || 0;
    document.getElementById('gapSliderLabel').textContent = gap;
    gapValues[currentGapMode] = gap;
    switch (currentGapMode) {
        case 'section':
            updateSectionGap(gap);
            break;
        case 'heading':
            updateHeadingGap(gap);
            break;
        case 'paragraph':
            updateParagraphGap(gap);
            break;
    }
    updatePrintGaps();
    saveAppData();
}

function updateSectionGap(value) {
    const gap = parseInt(value) || 0;
    document.querySelectorAll('.section-title:not(:first-of-type)').forEach(el => el.style.marginTop = gap + 'px');
    document.querySelectorAll('.section-title:first-of-type').forEach(el => el.style.marginTop = Math.max(0, Math.floor(gap / 2)) + 'px');
}

function updateHeadingGap(value) {
    const gap = parseInt(value) || 0;
    document.querySelectorAll('.section-title + .problem-statement, .section-title + .algorithm, .section-title + .code-container, .section-title + .io-table, .section-title + .discussion')
        .forEach(el => el.style.marginTop = gap + 'px');
}

function updateParagraphGap(value) {
    const gap = parseInt(value) || 0;
    document.querySelectorAll('.discussion p, .problem-statement p').forEach(el => el.style.marginTop = gap + 'px');
    document.querySelectorAll('.discussion p + p, .problem-statement p + p').forEach(el => el.style.marginTop = gap + 'px');
}

function resetGaps() {
    gapValues = { section: 12, heading: 0, paragraph: 2 };
    const slider = document.getElementById('gapSlider');
    const value = gapValues[currentGapMode];
    slider.value = value;
    document.getElementById('gapSliderLabel').textContent = value;
    updateGapFromSlider(value);
    updatePrintGaps();
    saveAppData();
    const status = document.getElementById('editStatus');
    status.textContent = '🔄 Gaps reset!';
    setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
}

function initGaps() {
    gapValues = { section: 12, heading: 0, paragraph: 2 };
    setGapMode('section');
    updateSectionGap(gapValues.section);
    updateHeadingGap(gapValues.heading);
    updateParagraphGap(gapValues.paragraph);
    updatePrintGaps();
}

function updatePrintGaps() {
    const sectionGap = gapValues.section || 12;
    const headingGap = gapValues.heading || 0;
    const paragraphGap = gapValues.paragraph || 2;
    let styleTag = document.getElementById('printGapStyles');
    if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'printGapStyles';
        document.head.appendChild(styleTag);
    }
    styleTag.textContent = `
                @media print {
                    .section-title:not(:first-of-type) { margin-top: ${sectionGap}px !important; }
                    .section-title:first-of-type { margin-top: ${Math.max(0, Math.floor(sectionGap / 2))}px !important; }
                    .section-title + .problem-statement,
                    .section-title + .algorithm,
                    .section-title + .code-container,
                    .section-title + .io-table,
                    .section-title + .discussion { margin-top: ${headingGap}px !important; }
                    .discussion p, .problem-statement p { margin-top: ${paragraphGap}px !important; }
                    .discussion p + p, .problem-statement p + p { margin-top: ${paragraphGap}px !important; }
                }
            `;
}

// ================================================================
// SECTION 15: FONT WEIGHT
// ================================================================
function applyWeight(weight) {
    const el = getFocusedElement();
    if (!el) { alert('Please click inside a text section first.'); return; }
    el.classList.remove('weight-thin', 'weight-light', 'weight-regular', 'weight-medium', 'weight-bold', 'weight-black');
    const map = { '100': 'weight-thin', '300': 'weight-light', '400': 'weight-regular', '500': 'weight-medium', '700': 'weight-bold', '900': 'weight-black' };
    if (map[weight]) el.classList.add(map[weight]);
    document.querySelectorAll('.weight-controls button').forEach(btn => btn.classList.remove('active-weight'));
    const names = { '100': 'Thin', '300': 'Light', '400': 'Reg', '500': 'Med', '700': 'Bold', '900': 'Black' };
    document.querySelectorAll('.weight-controls button').forEach(btn => {
        if (btn.textContent === names[weight]) btn.classList.add('active-weight');
    });
    saveState();
    const status = document.getElementById('editStatus');
    status.textContent = 'Weight: ' + names[weight];
    setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
}

// ================================================================
// SECTION 16: SIZE FUNCTIONS
// ================================================================
function changeOverallSize(size) {
    const pt = parseFloat(size);
    document.querySelectorAll('.header, .section-title, .problem-statement, .algorithm, .discussion, .io-table td, .io-table th, .code-content, .line-numbers, .ab-custom-box-title, .ab-custom-box-body, .ab-quick-section-heading, .ab-quick-section-body')
        .forEach(el => {
            if (el.classList.contains('input-cell') || el.classList.contains('output-cell')) return;
            el.style.fontSize = pt + 'pt';
        });
    document.body.style.fontSize = pt + 'pt';
    saveAppData();
}

function changeHeadSize(size) {
    const pt = parseFloat(size);
    document.querySelectorAll('.header, .ab-custom-box-title, .ab-quick-section-heading').forEach(el => el.style.fontSize = pt + 'pt');
    saveAppData();
}

function changeBodySize(size) {
    const pt = parseFloat(size);
    document.querySelectorAll('.section-title, .problem-statement, .algorithm, .discussion, .io-table th, .io-table td:not(.input-cell):not(.output-cell), .ab-custom-box-title, .ab-custom-box-body, .ab-quick-section-heading, .ab-quick-section-body')
        .forEach(el => el.style.fontSize = pt + 'pt');
    saveAppData();
}

function changeCodeSize(size) {
    const pt = parseFloat(size);
    document.querySelectorAll('.code-content, .line-numbers').forEach(el => el.style.fontSize = pt + 'pt');
    saveAppData();
}

function changeSpecificSize(size) {
    const pt = parseFloat(size);
    if (focusedSectionType) {
        const map = { 'code-content': '.code-content', 'algorithm': '.algorithm', 'io-table': '.io-table td, .io-table th', 'problem-statement': '.problem-statement', 'discussion': '.discussion', 'text': '[data-field]' };
        const selector = map[focusedSectionType] || '[data-field]';
        document.querySelectorAll(selector).forEach(el => el.style.fontSize = pt + 'pt');
    }
    saveAppData();
}

// ================================================================
// SECTION 17: FONT FUNCTIONS
// ================================================================
function changeHeadingFont(font) {
    document.querySelectorAll('.header, .section-title, .io-table th, .ab-custom-box-title, .ab-quick-section-heading').forEach(el => el.style.fontFamily = font);
    saveAppData();
}

function changeBodyFont(font) {
    document.querySelectorAll('.problem-statement, .algorithm, .discussion, .io-table td:not(.input-cell):not(.output-cell), .ab-custom-box-body, .ab-quick-section-body')
        .forEach(el => { if (!el.closest('.code-container')) el.style.fontFamily = font; });
    saveAppData();
}

function changeCodeFont(font) {
    document.querySelectorAll('.code-content, .line-numbers').forEach(el => el.style.fontFamily = font);
    saveAppData();
}

// ================================================================
// SECTION 18: PAGE MARGINS
// ================================================================
function updatePageMargins() {
    const top = document.getElementById('marginTop')?.value || '12';
    const right = document.getElementById('marginRight')?.value || '14';
    const bottom = document.getElementById('marginBottom')?.value || '12';
    const left = document.getElementById('marginLeft')?.value || '14';
    
    // Screen preview padding
    document.querySelectorAll('.page').forEach(page => {
        page.style.padding = top + 'mm ' + right + 'mm ' + bottom + 'mm ' + left + 'mm';
    });
    
    // Print margins via @page (this is what actually controls printed page margins)
    let styleTag = document.getElementById('dynamicPrintMargins');
    if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'dynamicPrintMargins';
        document.head.appendChild(styleTag);
    }
    styleTag.textContent = `
                @page {
                    size: A4 portrait;
                    margin: ${top}mm ${right}mm ${bottom}mm ${left}mm !important;
                }
            `;
    saveAppData();
}

// ================================================================
// SECTION 19: IMPORT / EXPORT
// ================================================================
function importMarkdown() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md,.markdown,.txt';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            const markdown = e.target.result;
            try {
                renderAssignment(markdown);
                currentMarkdown = markdown;
                saveAppData();
                const status = document.getElementById('editStatus');
                status.textContent = '✅ Imported!';
                setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 2000);
            } catch (error) {
                alert('Error importing markdown: ' + error.message);
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function downloadTemplate() {
    const template = `# Assignment 1
---

### QUESTION
Write your question / problem statement here.

### SOURCE CODE
\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Assignment</title>
  <style>
    /* internal CSS example */
    .card { border: 1px solid black; padding: 12pt; }
  </style>
</head>
<body>
  <div class="card">
    <!-- content -->
  </div>
</body>
</html>
\`\`\`

### PREVIEW
![Screenshot 1](data:image/png;base64,PLACEHOLDER_BASE64_HERE)

---Img---

![Screenshot 2](path/or/another/base64)

### DISCUSSION
Write your discussion here. You can use **bold** or *italic* text.

You can also add multiple paragraphs.

***`;
    
    const blob = new Blob([template], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'assignment_template.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    const status = document.getElementById('editStatus');
    status.textContent = '📄 Template downloaded!';
    setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 2000);
}

// ================================================================
// STATIC HTML EXPORT – standalone assignment document
// ================================================================
async function exportStaticHTML() {
    const page = document.getElementById('pageContent');
    if (!page) return;

    const clone = page.cloneNode(true);
    clone.id = 'exportedAssignment';
    clone.classList.remove('edit-mode', 'editor-active');
    clone.querySelectorAll('[data-ab-hidden-storage], .ab-hidden-block, .ab-hidden-modal, .editor-active, .remove-page-break').forEach(el => el.remove());
    clone.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable'));
    clone.querySelectorAll('[data-placeholder]').forEach(el => el.removeAttribute('data-placeholder'));
    clone.querySelectorAll('[data-ab-selected], [data-ab-block-selected]').forEach(el => {
        el.removeAttribute('data-ab-selected');
        el.removeAttribute('data-ab-block-selected');
    });

    let cssText = '';
    try {
        const cssLink = document.querySelector('link[rel="stylesheet"][href*="styles.css"]');
        if (cssLink) {
            const response = await fetch(cssLink.href, { cache: 'no-cache' });
            if (!response.ok) throw new Error('Stylesheet could not be loaded');
            cssText = await response.text();
        }
    } catch (error) {
        alert('Could not package the stylesheet. Please open Assignment Builder through localhost or HTTPS and try again.');
        console.error('Static HTML export failed:', error);
        return;
    }

    // Carry over runtime-generated print rules (margins, spacing and any user-applied dynamic styles).
    const runtimeStyles = Array.from(document.head.querySelectorAll('style')).map(style => style.textContent).join('\n');
    const titleText = clone.querySelector('.header')?.textContent?.trim() || 'Assignment';
    const exportOverrides = `
        html, body { background:#fff !important; padding:0 !important; margin:0 !important; }
        #exportedAssignment { margin:0 auto !important; box-shadow:none !important; }
        .toolbar, .ab-hidden-modal, [data-ab-hidden-storage], .ab-hidden-block, .remove-page-break { display:none !important; }
        @media screen { body { padding:16px !important; background:#eee !important; } #exportedAssignment { box-shadow:0 0 10px rgba(0,0,0,.15) !important; } }
        @media print { body { padding:0 !important; background:#fff !important; } #exportedAssignment { box-shadow:none !important; margin:0 !important; } }
    `;
    const fontLinks = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'))
        .filter(link => link.href.includes('fonts.googleapis.com'))
        .map(link => `<link rel="stylesheet" href="${link.href}">`).join('\n');

    const documentHTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHTML(titleText)}</title>
${fontLinks}
<style>\n${cssText}\n${runtimeStyles}\n${exportOverrides}\n</style>
</head>
<body>
${clone.outerHTML}
</body>
</html>`;

    const blob = new Blob([documentHTML], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = (titleText.replace(/[^a-z0-9-_]+/gi, '-').replace(/^-+|-+$/g, '') || 'assignment') + '.html';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    const status = document.getElementById('editStatus');
    if (status) {
        status.textContent = 'Static HTML exported';
        setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1800);
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

// ================================================================
// SECTION 19.5: IMAGE UPLOAD → BASE64 CONVERTER + PREVIEW INSERT
// ================================================================
function triggerImageUpload() {
    document.getElementById('imageUploadInput').click();
}

function handleImageUpload(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    const status = document.getElementById('editStatus');
    status.textContent = '⏳ Converting image(s)…';
    
    let processed = 0;
    const total = files.length;
    const newImages = [];
    
    Array.from(files).forEach((file, index) => {
        if (!file.type.startsWith('image/')) {
            processed++;
            if (processed === total) finishImageUpload(newImages);
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            const dataUrl = e.target.result; // full data:image/...;base64,...
            newImages.push({
                alt: file.name.replace(/\.[^/.]+$/, '') || `Screenshot ${index + 1}`,
                src: dataUrl
            });
            processed++;
            if (processed === total) {
                finishImageUpload(newImages);
            }
        };
        reader.onerror = function() {
            console.warn('Failed to read file:', file.name);
            processed++;
            if (processed === total) finishImageUpload(newImages);
        };
        reader.readAsDataURL(file);
    });
    
    // Reset input so the same file can be selected again later
    event.target.value = '';
}

function finishImageUpload(newImages) {
    if (newImages.length === 0) {
        alert('No valid images selected.');
        document.getElementById('editStatus').textContent = editMode ? 'Edit ON' : 'View';
        return;
    }
    
    // 1. Insert into the live DOM (PREVIEW section)
    insertImagesIntoPreview(newImages);
    
    // 2. Also append to currentMarkdown so it survives re-render / save
    appendImagesToMarkdown(newImages);
    
    saveState();
    saveAppData();
    
    const status = document.getElementById('editStatus');
    status.textContent = `✅ ${newImages.length} image(s) added to PREVIEW`;
    setTimeout(() => {
        status.textContent = editMode ? 'Edit ON' : 'View';
    }, 2500);
}

function insertImagesIntoPreview(images) {
    const page = document.getElementById('pageContent');
    let previewWrapper = page.querySelector('.preview-section');
    
    // If PREVIEW section does not exist yet, create the title + wrapper
    if (!previewWrapper) {
        const discTitle = Array.from(page.querySelectorAll('.section-title'))
            .find(el => el.textContent.trim() === 'DISCUSSION');
        const sourceTitle = Array.from(page.querySelectorAll('.section-title'))
            .find(el => el.textContent.trim() === 'SOURCE');
        
        const titleEl = document.createElement('div');
        titleEl.className = 'section-title';
        titleEl.setAttribute('contenteditable', 'false');
        titleEl.setAttribute('data-field', 'heading-preview');
        titleEl.textContent = 'PREVIEW';
        
        previewWrapper = document.createElement('div');
        previewWrapper.className = 'preview-section';
        previewWrapper.setAttribute('data-field', 'preview');
        previewWrapper.style.display = 'flex';
        previewWrapper.style.flexDirection = 'column';
        previewWrapper.style.gap = '12pt';
        previewWrapper.style.margin = '4pt 0 8pt 0';
        
        if (discTitle) {
            page.insertBefore(titleEl, discTitle);
            page.insertBefore(previewWrapper, discTitle);
        } else if (sourceTitle) {
            let insertAfter = sourceTitle.nextElementSibling;
            while (insertAfter && (insertAfter.classList.contains('code-container') || insertAfter.classList.contains('code-terminal-wrapper'))) {
                insertAfter = insertAfter.nextElementSibling;
            }
            if (insertAfter) {
                page.insertBefore(titleEl, insertAfter);
                page.insertBefore(previewWrapper, insertAfter);
            } else {
                page.appendChild(titleEl);
                page.appendChild(previewWrapper);
            }
        } else {
            page.appendChild(titleEl);
            page.appendChild(previewWrapper);
        }
    }
    
    // Keep any EXISTING real images (already have <img src="data:...">)
    const keptImages = [];
    previewWrapper.querySelectorAll('.image-panel img[src]').forEach(imgEl => {
        if (imgEl.src && imgEl.src.startsWith('data:image/')) {
            keptImages.push({
                alt: imgEl.alt || 'Screenshot',
                src: imgEl.src
            });
        }
    });
    
    // Merge: old real images + newly uploaded ones
    const allImages = keptImages.concat(images);
    
    // COMPLETELY clear the preview section and rebuild
    previewWrapper.innerHTML = '';
    
    allImages.forEach((img, idx) => {
        const panel = document.createElement('div');
        panel.className = 'image-panel';
        panel.style.cssText = 'border:1.4px solid #333; background:#fff; display:flex; flex-direction:column; page-break-inside:avoid; break-inside:avoid;';
        
        const header = document.createElement('div');
        header.className = 'code-header';
        header.style.cssText = 'background:#ececec; padding:3px 9px; font-size:8.5pt; border-bottom:1px solid #ccc;';
        header.innerHTML = `<span>Website Output ${idx + 1}</span>`;
        panel.appendChild(header);
        
        const body = document.createElement('div');
        body.style.cssText = 'padding:10pt; display:flex; justify-content:center; align-items:center; page-break-inside:avoid; break-inside:avoid;';
        
        const wrapper = document.createElement('div');
        wrapper.className = 'website-image-wrapper';
        wrapper.style.cssText = 'border:1px solid #ccc; padding:6pt; max-width:100%; background:#fff; page-break-inside:avoid; break-inside:avoid;';
        
        const imageEl = document.createElement('img');
        imageEl.src = img.src;
        imageEl.alt = img.alt || ('Screenshot ' + (idx + 1));
        imageEl.style.cssText = 'display:block; max-width:100%; height:auto; object-fit:contain; page-break-inside:avoid; break-inside:avoid;';
        imageEl.dataset.base64 = img.src;
        
        wrapper.appendChild(imageEl);
        body.appendChild(wrapper);
        panel.appendChild(body);
        previewWrapper.appendChild(panel);
    });
    
    // Safety: if somehow no images, put a single empty placeholder back
    if (allImages.length === 0) {
        const panel = document.createElement('div');
        panel.className = 'image-panel';
        panel.style.cssText = 'border:1.4px solid #333; background:#fff; display:flex; flex-direction:column; page-break-inside:avoid;';
        const header = document.createElement('div');
        header.className = 'code-header';
        header.style.cssText = 'background:#ececec; padding:3px 9px; font-size:8.5pt; border-bottom:1px solid #ccc;';
        header.innerHTML = '<span>Website Output</span>';
        panel.appendChild(header);
        const body = document.createElement('div');
        body.style.cssText = 'padding:10pt; display:flex; justify-content:center; align-items:center;';
        const wrapper = document.createElement('div');
        wrapper.className = 'website-image-wrapper';
        wrapper.style.cssText = 'border:1px solid #ccc; padding:6pt; max-width:100%; background:#fff;';
        const ph = document.createElement('div');
        ph.style.cssText = 'width:100%; min-height:120px; background:#f5f5f5; display:flex; align-items:center; justify-content:center; color:#666; font-style:italic;';
        ph.textContent = 'Upload an image using the 📷 button';
        wrapper.appendChild(ph);
        body.appendChild(wrapper);
        panel.appendChild(body);
        previewWrapper.appendChild(panel);
    }
}

function appendImagesToMarkdown(images) {
    // Append markdown image lines under ### PREVIEW
    let md = currentMarkdown || '';
    
    const imgLines = images.map(img => `![${img.alt}](${img.src})`).join('\n\n');
    
    if (md.match(/###\s+PREVIEW/i)) {
        // Insert before the next ### or at the end of the PREVIEW section
        md = md.replace(/(###\s+PREVIEW\s*\n)([\s\S]*?)(?=\n###\s+|\n\*\*\*|$)/i, (match, header, body) => {
            // Remove pure placeholder markers if present
            let cleaned = body.replace(/---Img---/gi, '').trim();
            if (cleaned) cleaned += '\n\n';
            return header + cleaned + imgLines + '\n';
        });
    } else {
        // No PREVIEW section yet – add one before DISCUSSION or at the end
        const previewBlock = `\n\n### PREVIEW\n${imgLines}\n`;
        if (md.match(/###\s+DISCUSSION/i)) {
            md = md.replace(/(###\s+DISCUSSION)/i, previewBlock + '\n$1');
        } else {
            md = md.trim() + previewBlock;
        }
    }
    
    currentMarkdown = md;
}

// ================================================================
// SECTION 20: CONTEXT & FOCUS
// ================================================================
function updateContext(element) {
    const toolbar = document.getElementById('toolbar');
    const contextHint = document.getElementById('contextHint');
    const contextName = document.getElementById('contextName');
    const specificSizeGroup = document.getElementById('specificSizeGroup');
    const ioSizeGroup = document.getElementById('ioSizeGroup');
    const ioFontGroup = document.getElementById('ioFontGroup');
    
    document.querySelectorAll('.context-btn').forEach(btn => btn.classList.remove('active'));
    const hideButton = document.getElementById('ctxHideBlock');
    if (hideButton) hideButton.classList.remove('active');
    
    if (!element) {
        toolbar.classList.remove('context-active');
        contextHint.classList.remove('active');
        specificSizeGroup.style.display = 'none';
        ioSizeGroup.style.display = 'none';
        ioFontGroup.style.display = 'none';
        focusedSectionType = null;
        return;
    }
    
    const isCode = element.classList.contains('code-content');
    const isAlgorithm = element.classList.contains('algorithm');
    const isTable = element.closest('.io-table') !== null;
    const isProblem = element.closest('.problem-statement') !== null;
    const isDiscussion = element.closest('.discussion') !== null;
    const isTextElement = element.closest('[data-field]') !== null && !isCode && !isAlgorithm && !isTable;
    const isRendered = element.classList.contains('rendered-markdown');
    
    toolbar.classList.add('context-active');
    contextHint.classList.add('active');
    
    if (isCode) {
        focusedSectionType = 'code-content';
        contextName.textContent = 'Code';
        document.getElementById('ctxFormatC').classList.add('active');
        specificSizeGroup.style.display = 'flex';
        ioSizeGroup.style.display = 'none';
        ioFontGroup.style.display = 'none';
        if (isRendered) { document.getElementById('ctxUnrenderMD').classList.add('active'); document.getElementById('ctxEditRawParagraph').classList.add('active'); }
    } else if (isAlgorithm) {
        focusedSectionType = 'algorithm';
        contextName.textContent = 'Algorithm';
        document.getElementById('ctxFormatAlgo').classList.add('active');
        specificSizeGroup.style.display = 'flex';
        ioSizeGroup.style.display = 'none';
        ioFontGroup.style.display = 'none';
    } else if (isTable) {
        focusedSectionType = 'io-table';
        contextName.textContent = 'Table';
        document.getElementById('ctxAddRow').classList.add('active');
        document.getElementById('ctxDeleteRow').classList.add('active');
        document.getElementById('ctxAddCol').classList.add('active');
        document.getElementById('ctxDeleteCol').classList.add('active');
        specificSizeGroup.style.display = 'none';
        ioSizeGroup.style.display = 'flex';
        ioFontGroup.style.display = 'flex';
    } else if (isProblem) {
        focusedSectionType = 'problem-statement';
        contextName.textContent = 'Problem';
        document.getElementById('ctxRenderMD').classList.add('active');
        if (isRendered) { document.getElementById('ctxUnrenderMD').classList.add('active'); document.getElementById('ctxEditRawParagraph').classList.add('active'); }
        specificSizeGroup.style.display = 'flex';
        ioSizeGroup.style.display = 'none';
        ioFontGroup.style.display = 'none';
    } else if (isDiscussion) {
        focusedSectionType = 'discussion';
        contextName.textContent = 'Discussion';
        document.getElementById('ctxRenderMD').classList.add('active');
        if (isRendered) { document.getElementById('ctxUnrenderMD').classList.add('active'); document.getElementById('ctxEditRawParagraph').classList.add('active'); }
        specificSizeGroup.style.display = 'flex';
        ioSizeGroup.style.display = 'none';
        ioFontGroup.style.display = 'none';
    } else if (isTextElement) {
        focusedSectionType = 'text';
        contextName.textContent = 'Text';
        document.getElementById('ctxRenderMD').classList.add('active');
        if (isRendered) { document.getElementById('ctxUnrenderMD').classList.add('active'); document.getElementById('ctxEditRawParagraph').classList.add('active'); }
        specificSizeGroup.style.display = 'flex';
        ioSizeGroup.style.display = 'none';
        ioFontGroup.style.display = 'none';
    } else {
        focusedSectionType = null;
        specificSizeGroup.style.display = 'none';
        ioSizeGroup.style.display = 'none';
        ioFontGroup.style.display = 'none';
    }
    
    document.getElementById('ctxAlignLeft').classList.add('active');
    document.getElementById('ctxAlignCenter').classList.add('active');
    document.getElementById('ctxAlignRight').classList.add('active');
    document.getElementById('ctxAlignJustify').classList.add('active');
    // Hide Block is contextual: show it only after a real content block is selected.
    if (editMode && findFocusedBlockGroup().length && hideButton) {
        hideButton.classList.add('active');
        hideButton.disabled = false;
    } else if (hideButton) {
        hideButton.classList.remove('active');
    }
}

function getFocusedElement() {
    const active = document.activeElement;
    if (active && (active.matches('[contenteditable="true"]') || active.matches('[data-field]'))) return active;
    if (lastFocusedElement && document.contains(lastFocusedElement)) return lastFocusedElement;
    const editable = document.querySelector('[contenteditable="true"]');
    if (editable) {
        editable.focus();
        lastFocusedElement = editable;
        return editable;
    }
    return null;
}

// ================================================================
// SECTION 21: CONTEXT BUTTON ACTIONS
// ================================================================
function formatFocusedC() {
    return formatFocusedCode();
}


// Detect commonly recognisable code patterns
function detectCodeLanguage(source) {
    
    const code = source.trim();
    
    if (!code) return null;
    
    if (/^<!doctype|^<html|<\/?[a-z][\s>]/i.test(code)) {
        return 'html';
    }
    
    try {
        JSON.parse(code);
        return 'json';
    } catch (e) {}
    
    if (/^\s*(query|mutation|subscription|schema|input|enum|scalar)\b/im.test(code)) {
        return 'graphql';
    }
    
    if (/^\s*(@media|@import|[.#][\w-]+)\s*[{,]/im.test(code) &&
        /:\s*[^;{}]+;/.test(code)) {
        return 'css';
    }
    
    if (/\b(interface|enum|implements)\b|:\s*(string|number|boolean)\b/.test(code)) {
        return 'typescript';
    }
    
    if (/\b(const|let|var|function|return|import|export|console)\b|=>/.test(code)) {
        return 'javascript';
    }
    
    if (/^\s*[\w.-]+\s*:\s*.+$/m.test(code) && !/[{};]/.test(code)) {
        return 'yaml';
    }
    
    if (/^\s*(#{1,6}\s|[-*]\s|\d+\.\s)/m.test(code)) {
        return 'markdown';
    }
    
    return null;
}


// Main Prettier formatting function
async function formatFocusedCode() {
    
    const el = getFocusedElement();
    
    if (!el || !el.classList.contains('code-content')) {
        alert('Please click inside a source-code block first.');
        return;
    }
    
    if (!window.prettier || !window.prettier.format) {
        alert('Prettier could not load. Check your library paths.');
        return;
    }
    
    const selector = document.getElementById('codeLanguage');
    
    let language = selector ? selector.value : 'auto';
    
    if (language === 'auto') {
        language = detectCodeLanguage(el.textContent);
        
        if (!language) {
            alert('Language could not be detected. Please select it manually.');
            return;
        }
    }
    
    const parserMap = {
        html: 'html', css: 'css', javascript: 'babel', typescript: 'babel-ts',
        json: 'json', markdown: 'markdown', yaml: 'yaml', graphql: 'graphql'
    };
    const isCFamily = language === 'c' || language === 'cpp';
    const parser = parserMap[language];
    if (!isCFamily && !parser) {
        alert('This language is not currently supported.');
        return;
    }
    
    try {
        const status = document.getElementById('editStatus');
        status.textContent = isCFamily ? 'Loading C formatter...' : 'Formatting...';
        let formatted;
        if (isCFamily) {
            // Load once, on demand. Awaiting this promise prevents the module/app.js race.
            if (!window.clangFormatPromise) {
                window.clangFormatPromise = import('./libs/clang-format/clang-format-web.js')
                    .then(async module => {
                        await module.default();
                        window.clangFormatModule = module;
                        return module;
                    }).catch(error => {
                        window.clangFormatPromise = null;
                        throw error;
                    });
            }
            const clang = await window.clangFormatPromise;
            status.textContent = 'Formatting C/C++...';
            const indent = Math.max(1, Math.min(16, Number(codeTabSize) || 4));
            const style = `BasedOnStyle: LLVM\nIndentWidth: ${indent}\nTabWidth: ${indent}\nUseTab: Never\nColumnLimit: 80\nBreakBeforeBraces: Attach\nAllowShortIfStatementsOnASingleLine: Never\n`;
            const filename = language === 'c' ? 'assignment.c' : 'assignment.cpp';
            formatted = clang.format(el.textContent, filename, style);
        } else {
            formatted = await window.prettier.format(el.textContent, {
                parser,
                plugins: Object.values(window.prettierPlugins || {}),
                tabWidth: codeTabSize,
                useTabs: false,
                semi: true,
                singleQuote: false,
                printWidth: 80
            });
        }
        el.textContent = formatted.trimEnd();
        
        updateLineNumbersFor(el);
        
        saveState();
        saveAppData();
        
        status.textContent = 'Code formatted successfully!';
        
        setTimeout(() => {
            status.textContent = editMode ? 'Edit ON' : 'View';
        }, 1800);
        
    } catch (error) {
        
        console.error('Code formatter error:', error);
        
        alert(
            'Formatting failed. Check whether the selected language is correct and that the local formatter files are present.\n\n' +
            error.message
        );
        
        document.getElementById('editStatus').textContent =
            editMode ? 'Edit ON' : 'View';
    }
}

function formatAlgorithm() {
    const el = getFocusedElement();
    if (!el || !el.classList.contains('algorithm')) { alert('Please click inside the algorithm section first.'); return; }
    const formatted = formatAlgorithmText(el.textContent);
    el.textContent = formatted;
    saveState();
    const status = document.getElementById('editStatus');
    status.textContent = '✅ Algorithm formatted!';
    setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
}

// Safe, lightweight Markdown renderer for focused text blocks.
// Uses DOM nodes/textContent rather than injecting raw user HTML.
function appendMarkdownInline(parent, source) {
    const pattern = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(source)) !== null) {
        if (match.index > lastIndex) {
            parent.appendChild(document.createTextNode(source.slice(lastIndex, match.index)));
        }

        const token = match[0];
        let node;
        if (token.startsWith('**')) {
            node = document.createElement('strong');
            node.textContent = token.slice(2, -2);
        } else if (token.startsWith('*')) {
            node = document.createElement('em');
            node.textContent = token.slice(1, -1);
        } else if (token.startsWith('`')) {
            node = document.createElement('code');
            node.textContent = token.slice(1, -1);
        } else {
            const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
            node = document.createElement('a');
            node.textContent = linkMatch[1];
            node.href = linkMatch[2];
            node.target = '_blank';
            node.rel = 'noopener noreferrer';
        }
        parent.appendChild(node);
        lastIndex = pattern.lastIndex;
    }

    if (lastIndex < source.length) {
        parent.appendChild(document.createTextNode(source.slice(lastIndex)));
    }
}

function buildMarkdownFragment(source) {
    const fragment = document.createDocumentFragment();
    const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();
        if (!trimmed) { i++; continue; }

        // Fenced code block
        const fence = trimmed.match(/^```([\w+-]*)\s*$/);
        if (fence) {
            const language = fence[1].toLowerCase();
            const codeLines = [];
            i++;
            while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
                codeLines.push(lines[i]);
                i++;
            }
            if (i < lines.length) i++;
            const pre = document.createElement('pre');
            pre.className = 'markdown-code-block';
            const code = document.createElement('code');
            if (language) code.className = 'language-' + language.replace(/[^a-z0-9_-]/g, '');
            code.textContent = codeLines.join('\n');
            pre.appendChild(code);
            fragment.appendChild(pre);
            continue;
        }

        const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
        if (heading) {
            const h = document.createElement('h' + heading[1].length);
            appendMarkdownInline(h, heading[2]);
            fragment.appendChild(h);
            i++;
            continue;
        }

        if (/^(---+|\*\*\*+|___+)$/.test(trimmed)) {
            fragment.appendChild(document.createElement('hr'));
            i++;
            continue;
        }

        if (/^>\s?/.test(trimmed)) {
            const quote = document.createElement('blockquote');
            while (i < lines.length && /^\s*>/.test(lines[i])) {
                const p = document.createElement('p');
                const rawLine = lines[i].replace(/^\s*>\s?/, '');
                p.dataset.mdSource = '> ' + rawLine;
                appendMarkdownInline(p, rawLine);
                quote.appendChild(p);
                i++;
            }
            fragment.appendChild(quote);
            continue;
        }

        const unordered = trimmed.match(/^[-*+]\s+(.+)$/);
        const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/);
        if (unordered || ordered) {
            const list = document.createElement(unordered ? 'ul' : 'ol');
            const itemPattern = unordered ? /^\s*[-*+]\s+(.+)$/ : /^\s*\d+[.)]\s+(.+)$/;
            while (i < lines.length) {
                const item = lines[i].match(itemPattern);
                if (!item) break;
                const li = document.createElement('li');
                appendMarkdownInline(li, item[1]);
                list.appendChild(li);
                i++;
            }
            fragment.appendChild(list);
            continue;
        }

        // Paragraph: gather consecutive non-blank lines until a block begins.
        const paragraphLines = [];
        while (i < lines.length && lines[i].trim()) {
            const candidate = lines[i].trim();
            if (/^(#{1,6}\s|```|>|[-*+]\s+|\d+[.)]\s+|---+$|\*\*\*+$|___+$)/.test(candidate)) break;
            paragraphLines.push(candidate);
            i++;
        }
        if (paragraphLines.length) {
            const p = document.createElement('p');
            p.dataset.mdSource = paragraphLines.join('\n');
            paragraphLines.forEach((part, index) => {
                if (index) p.appendChild(document.createElement('br'));
                appendMarkdownInline(p, part);
            });
            fragment.appendChild(p);
        } else {
            // Avoid getting stuck on an unrecognised block marker.
            const p = document.createElement('p');
            p.dataset.mdSource = line;
            appendMarkdownInline(p, line);
            fragment.appendChild(p);
            i++;
        }
    }
    return fragment;
}

function renderFocusedMarkdown() {
    const el = getFocusedElement();
    if (!el) { alert('Please click inside a text section first.'); return; }
    if (el.classList.contains('rendered-markdown')) {
        alert('This section is already rendered. Use Unrender MD first.');
        return;
    }

    const original = el.textContent;
    if (!original.trim()) { alert('There is no Markdown content to render.'); return; }

    saveState();
    el.setAttribute('data-markdown-original', original);
    el.replaceChildren(buildMarkdownFragment(original));
    el.classList.add('rendered-markdown');
    el.setAttribute('data-markdown-rendered', 'true');
    saveState();
    saveAppData();

    const status = document.getElementById('editStatus');
    status.textContent = 'Markdown rendered';
    setTimeout(() => { status.textContent = editMode ? 'Edit ON' : 'View'; }, 1500);
}

function unrenderFocusedMarkdown() {
    const el = getFocusedElement();
    if (!el) { alert('Please click inside a rendered text section first.'); return; }
    if (!el.classList.contains('rendered-markdown')) {
        alert('This section is not rendered Markdown.');
        return;
    }

    const original = el.getAttribute('data-markdown-original');
    if (original === null) {
        alert('The original Markdown text is unavailable for this block.');
        return;
    }

    saveState();
    el.textContent = original;
    el.classList.remove('rendered-markdown');
    el.removeAttribute('data-markdown-rendered');
    el.removeAttribute('data-markdown-original');
    saveState();
    saveAppData();

    const status = document.getElementById('editStatus');
    status.textContent = 'Markdown restored';
    setTimeout(() => { status.textContent = editMode ? 'Edit ON' : 'View'; }, 1500);
}

function editFocusedParagraphMarkdown() {
    const focused = getFocusedElement();
    const selectionNode = window.getSelection()?.anchorNode;
    const selectionElement = selectionNode?.nodeType === Node.ELEMENT_NODE ? selectionNode : selectionNode?.parentElement;
    const paragraph = selectionElement?.closest('p[data-md-source]') || focused?.closest('p[data-md-source]') || (focused?.matches('p[data-md-source]') ? focused : null);
    if (!paragraph) { alert('Click inside a rendered Markdown paragraph first.'); return; }
    const edited = prompt('Edit this paragraph as raw Markdown:', paragraph.dataset.mdSource || paragraph.textContent);
    if (edited === null) return;
    const fragment = buildMarkdownFragment(edited);
    const firstReplacement = fragment.firstElementChild || document.createElement('p');
    if (!fragment.childNodes.length) firstReplacement.textContent = '';
    if (firstReplacement.tagName === 'P' && !firstReplacement.dataset.mdSource) firstReplacement.dataset.mdSource = edited;
    paragraph.replaceWith(fragment);
    if (editMode) {
        const editableHost = firstReplacement.closest('[contenteditable]') || firstReplacement;
        if (!editableHost.hasAttribute('contenteditable')) editableHost.setAttribute('contenteditable', 'true');
    }
    lastFocusedElement = firstReplacement;
    selectedBlockElement = firstReplacement;
    firstReplacement.focus?.();
    saveState(); saveAppData();
}

function setContentBorderStyle() {
    const radius = Math.max(0, Math.min(40, Number(document.getElementById('contentRadius')?.value ?? 8)));
    const width = Math.max(0, Math.min(12, Number(document.getElementById('contentBorderWidth')?.value ?? 1)));
    document.documentElement.style.setProperty('--ab-content-radius', radius + 'px');
    document.documentElement.style.setProperty('--ab-content-border-width', width + 'px');
    document.querySelectorAll('.code-container, .code-terminal-wrapper, .image-panel, .io-table, .ab-custom-box, .ab-quick-section').forEach(el => {
        el.style.borderRadius = radius + 'px';
        el.style.borderWidth = width + 'px';
    });
    saveAppData();
}

function toggleLineNumbers() {
    const page = document.getElementById('pageContent');
    const hidden = !page.classList.contains('hide-line-numbers');
    page.classList.toggle('hide-line-numbers', hidden);
    const btn = document.getElementById('btnToggleLineNumbers');
    if (btn) btn.textContent = hidden ? 'Show Numbers' : 'Hide Numbers';
    saveAppData();
}

function alignText(alignment) {
    const el = getFocusedElement();
    if (!el) { alert('Please click inside a text section first.'); return; }
    el.classList.remove('text-left', 'text-center', 'text-right', 'text-justify');
    el.classList.add('text-' + alignment);
    saveState();
    const status = document.getElementById('editStatus');
    status.textContent = '📐 Aligned ' + alignment;
    setTimeout(() => status.textContent = editMode ? 'Edit ON' : 'View', 1500);
}

// ================================================================
// SECTION 21.8: CUSTOM CONTENT BLOCKS
// ================================================================
function requireEditModeForBlockAction() {
    if (editMode) return true;
    alert('Please enable Edit mode first.');
    return false;
}

function setBlockEditable(block) {
    if (!block) return;
    block.querySelectorAll('[data-field], .ab-custom-box-title, .ab-custom-box-body, .ab-quick-section-heading, .ab-quick-section-body, .code-header span, .terminal-header, .section-title, .header').forEach(el => {
        el.setAttribute('contenteditable', editMode ? 'true' : 'false');
    });
}

function findFocusedBlockGroup() {
    const page = document.getElementById('pageContent');
    const focused = selectedBlockElement || getFocusedElement();
    if (!focused || !page.contains(focused)) return [];

    let block = focused.closest('.ab-custom-box, .ab-quick-section, .code-terminal-wrapper, .code-container, .terminal-container, .io-table, .preview-section, .problem-statement, .algorithm, .discussion, .image-panel, .section-title, .header');
    if (!block) block = focused.closest('[data-field]');
    if (!block || block === page || block.closest('[data-ab-hidden-storage]')) return [];

    const group = [block];
    const previous = block.previousElementSibling;
    if (previous && previous.classList.contains('section-title')) group.unshift(previous);
    if (block.classList.contains('section-title') && block.nextElementSibling) group.push(block.nextElementSibling);
    return [...new Set(group)];
}

function ensureHiddenStorage() {
    const page = document.getElementById('pageContent');
    let storage = page.querySelector(':scope > [data-ab-hidden-storage]');
    if (!storage) {
        storage = document.createElement('div');
        storage.setAttribute('data-ab-hidden-storage', 'true');
        storage.setAttribute('aria-hidden', 'true');
        storage.style.display = 'none';
        page.appendChild(storage);
    }
    return storage;
}

function getBlockLabel(wrapper) {
    const heading = wrapper.querySelector('.section-title, .code-header span, .terminal-header, .ab-custom-box-title, .ab-quick-section-heading, .header, [data-field^="heading-"]');
    if (heading && heading.textContent.trim()) return heading.textContent.trim();
    const text = (wrapper.textContent || '').replace(/\s+/g, ' ').trim();
    return text.slice(0, 55) || 'Untitled block';
}

function hideFocusedBlock() {
    if (!requireEditModeForBlockAction()) return;
    const group = findFocusedBlockGroup();
    if (!group.length) {
        document.getElementById('editStatus').textContent = 'Click a block first';
        return;
    }

    const storage = ensureHiddenStorage();
    const wrapper = document.createElement('div');
    wrapper.className = 'ab-hidden-item';
    wrapper.setAttribute('data-ab-hidden-label', '');
    group[0].parentNode.insertBefore(wrapper, group[0]);
    group.forEach(el => wrapper.appendChild(el));
    wrapper.setAttribute('data-ab-hidden-label', getBlockLabel(wrapper));

    selectedBlockElement = null;
    lastFocusedElement = null;
    updateContext(null);
    storage.appendChild(wrapper);
    saveState();
    saveAppData();
    document.getElementById('editStatus').textContent = 'Block hidden';
}

function captureEditorInsertionRange() {
    const page = document.getElementById('pageContent');
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    const node = range.commonAncestorContainer;
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (element && page.contains(element) && !element.closest('[data-ab-hidden-storage]')) {
        lastEditorRange = range.cloneRange();
    }
}

function getHiddenBlocksModal() {
    let modal = document.getElementById('abHiddenBlocksModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'abHiddenBlocksModal';
    modal.className = 'ab-hidden-modal';
    modal.innerHTML = `
      <div class="ab-hidden-dialog" role="dialog" aria-modal="true" aria-labelledby="abHiddenTitle">
        <div class="ab-hidden-dialog-head">
          <strong id="abHiddenTitle">Hidden blocks</strong>
          <button type="button" class="ab-hidden-close" onclick="closeHiddenBlocks()" aria-label="Close">×</button>
        </div>
        <p class="ab-hidden-help">Click Unhide to insert a block at your current cursor position.</p>
        <div class="ab-hidden-list" id="abHiddenList"></div>
      </div>`;
    modal.addEventListener('click', e => { if (e.target === modal) closeHiddenBlocks(); });
    document.body.appendChild(modal);
    return modal;
}

function showHiddenBlocks() {
    const page = document.getElementById('pageContent');
    const storage = page.querySelector('[data-ab-hidden-storage]');
    const hidden = storage ? Array.from(storage.querySelectorAll(':scope > .ab-hidden-item')) : [];
    const modal = getHiddenBlocksModal();
    const list = modal.querySelector('#abHiddenList');
    list.innerHTML = '';

    // Remember the insertion point before focus moves into the list dialog.
    captureEditorInsertionRange();

    if (!hidden.length) {
        list.innerHTML = '<div class="ab-hidden-empty">There are no hidden blocks.</div>';
    } else {
        hidden.forEach((item, index) => {
            const row = document.createElement('div');
            row.className = 'ab-hidden-row';
            const label = document.createElement('span');
            label.className = 'ab-hidden-row-label';
            label.textContent = item.getAttribute('data-ab-hidden-label') || getBlockLabel(item);
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'Unhide';
            button.addEventListener('click', () => restoreHiddenBlock(item));
            row.append(label, button);
            list.appendChild(row);
        });
    }
    modal.classList.add('open');
}

function closeHiddenBlocks() {
    const modal = document.getElementById('abHiddenBlocksModal');
    if (modal) modal.classList.remove('open');
}

function restoreHiddenBlock(item) {
    if (!item || !item.isConnected) return;
    const page = document.getElementById('pageContent');
    const fragment = document.createDocumentFragment();
    let lastInsertedNode = null;
    while (item.firstChild) {
        lastInsertedNode = item.firstChild;
        fragment.appendChild(item.firstChild);
    }
    item.remove();

    let range = lastEditorRange;
    const rangeNode = range && range.startContainer;
    const rangeElement = rangeNode && (rangeNode.nodeType === Node.ELEMENT_NODE ? rangeNode : rangeNode.parentElement);
    const rangeIsUsable = range && rangeNode && page.contains(rangeNode) &&
        !(rangeElement && rangeElement.closest('[data-ab-hidden-storage]'));

    if (rangeIsUsable) {
        range.deleteContents();
        range.insertNode(fragment);
        if (lastInsertedNode && lastInsertedNode.isConnected) {
            const selection = window.getSelection();
            selection.removeAllRanges();
            const after = document.createRange();
            after.setStartAfter(lastInsertedNode);
            after.collapse(true);
            selection.addRange(after);
            lastEditorRange = after.cloneRange();
        }
    } else {
        page.insertBefore(fragment, page.querySelector('[data-ab-hidden-storage]'));
    }

    closeHiddenBlocks();
    saveState();
    saveAppData();
    document.getElementById('editStatus').textContent = 'Block restored at cursor';
    const restored = selectedBlockElement = page.querySelector('.editor-active') || null;
    if (editMode) {
        page.querySelectorAll('.ab-custom-box-title, .ab-custom-box-body, .ab-quick-section-heading, .ab-quick-section-body, .code-header span, .terminal-header, .section-title, .header').forEach(el => el.setAttribute('contenteditable', 'true'));
    }
    if (restored && restored.isConnected) restored.focus();
}

function insertNewBlockAtCursor(block) {
    const page = document.getElementById('pageContent');
    const storage = page.querySelector(':scope > [data-ab-hidden-storage]');
    const range = lastEditorRange && lastEditorRange.cloneRange();
    const node = range && range.startContainer;
    const element = node ? (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement) : null;

    if (range && node && page.contains(node) && !(element && element.closest('[data-ab-hidden-storage]'))) {
        // Do not insert a new content block inside the literal code/terminal text area.
        const protectedContent = element && element.closest('.code-content, .terminal-content');
        const existingCustomBlock = element && element.closest('.ab-custom-box, .ab-quick-section');
        const protectedWrapper = protectedContent && protectedContent.closest('.code-container, .code-terminal-wrapper, .terminal-container');
        const anchorBlock = protectedWrapper || existingCustomBlock;

        if (anchorBlock) {
            let topLevel = anchorBlock;
            while (topLevel.parentElement && topLevel.parentElement !== page) topLevel = topLevel.parentElement;
            if (topLevel.parentElement === page) {
                page.insertBefore(block, topLevel.nextSibling || storage || null);
                return;
            }
        } else {
            // Match the Page Break behaviour: insert at the actual saved caret range.
            range.insertNode(block);
            return;
        }
    }
    page.insertBefore(block, storage || null);
}

function focusEditableAtEnd(element) {
    if (!element) return;
    element.focus();
    const range = document.createRange();
    range.selectNodeContents(element);
    range.collapse(false);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    lastEditorRange = range.cloneRange();
    lastFocusedElement = element;
    selectedBlockElement = element;
}

function addCustomBox() {
    if (!requireEditModeForBlockAction()) return;
    const box = document.createElement('div');
    box.className = 'ab-custom-box';
    const placement = document.getElementById('customBoxPlacement')?.value || 'cursor';
    if (document.getElementById('customBoxCompact')?.checked) box.classList.add('ab-custom-box-compact');
    box.setAttribute('data-ab-block', 'custom-box');

    const heading = document.createElement('div');
    heading.className = 'ab-custom-box-title';
    heading.setAttribute('data-field', 'custom-box-heading');
    heading.setAttribute('contenteditable', 'true');
    heading.textContent = 'CUSTOM BOX';

    const body = document.createElement('div');
    body.className = 'ab-custom-box-body';
    body.setAttribute('data-field', 'custom-box-body');
    body.setAttribute('contenteditable', 'true');
    body.setAttribute('data-placeholder', 'Write anything here...');
    body.textContent = 'Write anything here...';

    box.append(heading, body);
    const headingFont = document.getElementById('headingFont')?.value || "'Montserrat', sans-serif";
    const bodyFont = document.getElementById('bodyFont')?.value || "'Merriweather', serif";
    heading.style.fontFamily = headingFont;
    heading.style.fontSize = (document.getElementById('bodySize')?.value || '11') + 'pt';
    body.style.fontFamily = bodyFont;
    body.style.fontSize = (document.getElementById('bodySize')?.value || '11') + 'pt';
    if (placement === 'cursor') {
        insertNewBlockAtCursor(box);
    } else {
        const page = document.getElementById('pageContent');
        let anchor = selectedBlockElement || getFocusedElement();
        let top = anchor && anchor.closest('.ab-custom-box, .ab-quick-section, .code-terminal-wrapper, .code-container, .terminal-container, .io-table, .preview-section, .problem-statement, .algorithm, .discussion, .image-panel, .section-title, .header');
        if (!top) top = anchor;
        while (top && top.parentElement && top.parentElement !== page) top = top.parentElement;
        if (top && top.parentElement === page) page.insertBefore(box, placement === 'before' ? top : top.nextSibling);
        else insertNewBlockAtCursor(box);
    }
    focusEditableAtEnd(heading);
    saveState();
    saveAppData();
}

function addQuickSection() {
    if (!requireEditModeForBlockAction()) return;
    const section = document.createElement('section');
    section.className = 'ab-quick-section';
    section.setAttribute('data-ab-block', 'quick-section');

    const heading = document.createElement('div');
    heading.className = 'ab-quick-section-heading';
    heading.setAttribute('data-field', 'quick-section-heading');
    heading.setAttribute('contenteditable', 'true');
    heading.textContent = 'NEW SECTION';

    const body = document.createElement('div');
    body.className = 'ab-quick-section-body';
    body.setAttribute('data-field', 'quick-section-body');
    body.setAttribute('contenteditable', 'true');
    body.textContent = 'Start writing here...';

    section.append(heading, body);
    const headingFont = document.getElementById('headingFont')?.value || "'Montserrat', sans-serif";
    const bodyFont = document.getElementById('bodyFont')?.value || "'Merriweather', serif";
    heading.style.fontFamily = headingFont;
    heading.style.fontSize = (document.getElementById('bodySize')?.value || '11') + 'pt';
    body.style.fontFamily = bodyFont;
    body.style.fontSize = (document.getElementById('bodySize')?.value || '11') + 'pt';
    insertNewBlockAtCursor(section);
    focusEditableAtEnd(heading);
    saveState();
    saveAppData();
}

// ================================================================
// SECTION 22: TOOLBAR ZOOM
// ================================================================
function zoomToolbar(delta) {
    toolbarZoom = Math.max(0.5, Math.min(2.0, toolbarZoom + delta));
    document.getElementById('toolbar').style.transform = 'scale(' + toolbarZoom + ')';
    document.getElementById('toolbar').style.transformOrigin = 'top right';
    document.getElementById('zoomLevel').textContent = Math.round(toolbarZoom * 100) + '%';
    saveAppData();
}

// ================================================================
// SECTION 22.5: SIDE-BY-SIDE / TERMINAL MODE
// ================================================================
function toggleSideBySide() {
    sideBySideMode = !sideBySideMode;
    const btn = document.getElementById('btnSideBySide');
    const page = document.getElementById('pageContent');
    if (sideBySideMode) {
        btn.textContent = 'Classic Mode';
        btn.style.background = '#2e7d32';
        page.classList.add('side-by-side-active');
    } else {
        btn.textContent = 'Side-by-Side';
        btn.style.background = '#6a1b9a';
        page.classList.remove('side-by-side-active');
    }
    // Re-render to apply layout
    renderAssignment(currentMarkdown);
    // Restore edit mode if it was on
    if (editMode) {
        setTimeout(() => {
            document.querySelectorAll('[data-field], .code-content, .io-table td, .io-table th, .terminal-content, .code-header span, .terminal-header, .section-title, .header, .ab-custom-box-title, .ab-quick-section-heading').forEach(el => {
                el.setAttribute('contenteditable', 'true');
            });
            document.querySelectorAll('.page-break-wrapper').forEach(el => {
                el.setAttribute('contenteditable', 'false');
            });
        }, 100);
    }
    saveAppData();
    const status = document.getElementById('editStatus');
    status.textContent = sideBySideMode ? '🖥 Side-by-Side ON' : '📄 Classic Mode';
    setTimeout(() => {
        status.textContent = editMode ? 'Edit ON' : 'View';
    }, 1800);
}

function updateCodeTerminalSplit(value) {
    codeTerminalSplit = parseInt(value) || 68;
    const valLabel = document.getElementById('splitValueLabel');
    if (valLabel) valLabel.textContent = codeTerminalSplit + '%';
    const codePane = document.querySelector('.code-pane');
    const termPane = document.querySelector('.terminal-pane');
    if (codePane && termPane) {
        codePane.style.width = codeTerminalSplit + '%';
        codePane.style.flex = 'none';
        termPane.style.width = (100 - codeTerminalSplit) + '%';
        termPane.style.flex = 'none';
    }
    saveAppData();
}

function buildTerminalText(ioContent) {
    // Convert markdown table or raw I/O text into a terminal transcript
    if (!ioContent) return 'No input/output available.';
    
    const lines = ioContent.split('\n').filter(l => l.trim());
    // Detect if it is a markdown table
    const tableRows = lines.filter(l => l.trim().startsWith('|'));
    if (tableRows.length >= 2) {
        // Parse table: assume first data row after header has Input | Output
        let terminal = '';
        for (let i = 2; i < tableRows.length; i++) {
            const cells = parseTableRow(tableRows[i]);
            if (cells.length >= 1) {
                // Input cell may already contain multi-line prompts
                const inputText = cells[0].replace(/<br\s*\/?>/gi, '\n').replace(/&nbsp;/g, ' ').trim();
                terminal += inputText + '\n';
            }
            if (cells.length >= 2) {
                const outputText = cells[1].replace(/<br\s*\/?>/gi, '\n').replace(/&nbsp;/g, ' ').trim();
                if (outputText) terminal += outputText + '\n';
            }
        }
        return terminal.trim() || 'No sample I/O.';
    }
    
    // Fallback: treat whole content as terminal text
    return ioContent.replace(/<br\s*\/?>/gi, '\n').trim();
}

function createSideBySideBlock(codeContent, ioContent) {
    const wrapper = document.createElement('div');
    wrapper.className = 'code-terminal-wrapper';
    wrapper.setAttribute('data-side-by-side', 'true');
    
    // Slider controls
    const controls = document.createElement('div');
    controls.className = 'split-controls';
    controls.innerHTML = `
                <label>Code width</label>
                <input type="range" id="codeSplitSlider" min="40" max="85" value="${codeTerminalSplit}" 
                       oninput="updateCodeTerminalSplit(this.value)">
                <span class="split-value" id="splitValueLabel">${codeTerminalSplit}%</span>
            `;
    wrapper.appendChild(controls);
    
    // Body (two panes)
    const body = document.createElement('div');
    body.className = 'code-terminal-body';
    
    // --- CODE PANE ---
    const codePane = document.createElement('div');
    codePane.className = 'code-pane';
    codePane.style.width = codeTerminalSplit + '%';
    codePane.style.flex = 'none';
    
    const codeHeader = document.createElement('div');
    codeHeader.className = 'code-header';
    codeHeader.innerHTML = `<span>C Source Code</span>`;
    codePane.appendChild(codeHeader);
    
    const codeBlock = document.createElement('div');
    codeBlock.className = 'code-block';
    
    const lineNumbers = document.createElement('div');
    lineNumbers.className = 'line-numbers';
    codeBlock.appendChild(lineNumbers);
    
    const codeEl = document.createElement('div');
    codeEl.className = 'code-content';
    codeEl.setAttribute('contenteditable', 'false');
    codeEl.setAttribute('data-field', 'source');
    codeEl.setAttribute('spellcheck', 'false');
    codeEl.textContent = codeContent;
    codeBlock.appendChild(codeEl);
    
    codePane.appendChild(codeBlock);
    body.appendChild(codePane);
    
    // --- TERMINAL PANE ---
    const termPane = document.createElement('div');
    termPane.className = 'terminal-pane';
    termPane.style.width = (100 - codeTerminalSplit) + '%';
    termPane.style.flex = 'none';
    
    const termHeader = document.createElement('div');
    termHeader.className = 'terminal-header';
    termHeader.innerHTML = `<span>INPUT / OUTPUT</span>`;
    termPane.appendChild(termHeader);
    
    const termContent = document.createElement('div');
    termContent.className = 'terminal-content';
    termContent.setAttribute('contenteditable', 'false');
    termContent.setAttribute('data-field', 'terminal');
    termContent.setAttribute('spellcheck', 'false');
    termContent.textContent = buildTerminalText(ioContent);
    termPane.appendChild(termContent);
    
    body.appendChild(termPane);
    wrapper.appendChild(body);
    
    // Update line numbers after insert
    setTimeout(() => updateLineNumbersFor(codeEl), 20);
    
    return wrapper;
}

// ================================================================
// SECTION 23: EDIT MODE TOGGLE
// ================================================================
function toggleEdit() {
    editMode = !editMode;
    const btn = document.getElementById('btnEdit');
    const status = document.getElementById('editStatus');
    if (editMode) {
        btn.textContent = 'Disable Edit';
        btn.style.background = '#ef6c00';
        status.textContent = '✏️ Edit ON';
        
        status.style.color = '#81c784';
        document.getElementById('pageContent').classList.add('edit-mode');
        document.querySelectorAll('[data-field], .code-content, .io-table td, .io-table th, .terminal-content, .code-header span, .terminal-header, .section-title, .header, .ab-custom-box-title, .ab-quick-section-heading').forEach(el => {
            el.setAttribute('contenteditable', 'true');
        });
        document.querySelectorAll('.page-break-wrapper').forEach(el => {
            el.setAttribute('contenteditable', 'false');
        });
    } else {
        btn.textContent = 'Enable Edit';
        btn.style.background = '#2e7d32';
        status.textContent = '👁️ View';
        status.style.color = '#bbb';
        document.getElementById('pageContent').classList.remove('edit-mode');
        document.querySelectorAll('[data-field], .code-content, .io-table td, .io-table th, .terminal-content, .code-header span, .terminal-header, .section-title, .header, .ab-custom-box-title, .ab-quick-section-heading').forEach(el => {
            el.setAttribute('contenteditable', 'false');
        });
    }
    
    saveAppData();
}

// ================================================================
// SECTION 24: TOGGLE OPTIONS
// ================================================================
function togglePreserveFormat() {
    document.getElementById('pageContent').classList.toggle('preserve-format', document.getElementById('preserveFormat').checked);
    saveAppData();
}

function toggleCodeWrap() {
    document.getElementById('pageContent').classList.toggle('wrap-code', document.getElementById('wrapCode').checked);
    saveAppData();
}

function toggleBodyWrap() {
    document.getElementById('pageContent').classList.toggle('wrap-body', document.getElementById('wrapBody').checked);
    saveAppData();
}

// ================================================================
// SECTION 25: RESET
// ================================================================
function resetContent() {
    if (!confirm('Reset all content and formatting settings to default? You can undo this reset.')) {
        return;
    }

    // Reset always returns the page to View mode and synchronizes the button.
    editMode = false;
    const editButton = document.getElementById('btnEdit');
    const editStatus = document.getElementById('editStatus');
    const pageElement = document.getElementById('pageContent');
    pageElement.classList.remove('edit-mode');
    document.querySelectorAll('[data-field], .code-content, .io-table td, .io-table th, .terminal-content').forEach(el => {
        el.setAttribute('contenteditable', 'false');
    });
    if (editButton) {
        editButton.textContent = 'Enable Edit';
        editButton.style.background = '#2e7d32';
    }
    if (editStatus) {
        editStatus.textContent = 'View';
        editStatus.style.color = '#bbb';
    }
    
    // Preserve the current state before resetting.
    const previousState = document.getElementById('pageContent').innerHTML;
    
    currentMarkdown = DEFAULT_MARKDOWN;
    sideBySideMode = false;
    codeTerminalSplit = 68;
    gapValues = { section: 12, heading: 0, paragraph: 2 };
    currentGapMode = 'section';
    
    // Restore default toolbar settings.
    const defaults = {
        headingFont: "'Montserrat', sans-serif",
        bodyFont: "'Merriweather', serif",
        codeFont: "'Google Sans Code', monospace",
        overallSize: '11',
        headSize: '15.5',
        bodySize: '11',
        codeSize: '11',
        specificSize: '11',
        ioInputSize: '10.5',
        ioOutputSize: '10.5',
        ioInputFont: "'Fira Code', monospace",
        ioOutputFont: "'Roboto', sans-serif",
        marginTop: '12',
        marginRight: '14',
        marginBottom: '12',
        marginLeft: '14'
    };
    
    Object.entries(defaults).forEach(([id, value]) => {
        const control = document.getElementById(id);
        if (control) control.value = value;
    });
    
    document.getElementById('preserveFormat').checked = true;
    document.getElementById('wrapCode').checked = true;
    toggleCodeWrap();
    document.getElementById('wrapBody').checked = false;
    
    const sideBtn = document.getElementById('btnSideBySide');
    
    if (sideBtn) {
        sideBtn.textContent = 'Side-by-Side';
        sideBtn.style.background = '#6a1b9a';
    }
    
    // Render default assignment.
    renderAssignment(DEFAULT_MARKDOWN);
    
    const page = document.getElementById('pageContent');
    
    page.classList.remove(
        'side-by-side-active',
        'wrap-code',
        'wrap-body'
    );
    
    applyAllStyles();
    
    // Restore history, including the state before reset.
    refreshAllLineNumbers();
    const resetState = page.innerHTML;
    
    undoStack = [previousState, resetState];
    redoStack = [];
    
    // Save both content and history.
    saveAppData();
    
    const status = document.getElementById('editStatus');
    status.textContent = '🔄 Reset complete';
    
    setTimeout(() => {
        status.textContent = editMode ? 'Edit ON' : 'View';
    }, 2000);
}

// ================================================================
// SECTION 26: APPLY ALL STYLES
// ================================================================
function applyAllStyles() {
    const headingFont = document.getElementById('headingFont')?.value || "'Montserrat', sans-serif";
    const bodyFont = document.getElementById('bodyFont')?.value || "'Merriweather', serif";
    const codeFont = document.getElementById('codeFont')?.value || "'Google Sans Code', monospace";
    changeHeadingFont(headingFont);
    changeBodyFont(bodyFont);
    changeCodeFont(codeFont);
    const overallSize = document.getElementById('overallSize')?.value || "11";
    const headSize = document.getElementById('headSize')?.value || "15.5";
    const bodySize = document.getElementById('bodySize')?.value || "11";
    const codeSize = document.getElementById('codeSize')?.value || "11";
    changeOverallSize(overallSize);
    changeHeadSize(headSize);
    changeBodySize(bodySize);
    changeCodeSize(codeSize);
    updatePageMargins();
    setTimeout(() => {
        initGaps();
        applyIOStylesDirect();
        updatePrintGaps();
    }, 100);
}

function saveSettings() {
    saveAppData();
    updatePrintGaps();
    alert('✅ Settings saved!');
}

// ================================================================
// SECTION 27: DRAG HANDLE
// ================================================================
let isDragging = false,
    startX, startY, initialLeft, initialTop;
const toolbar = document.getElementById('toolbar');
const dragHandle = document.getElementById('dragHandle');

dragHandle.addEventListener('mousedown', (e) => {
    e.preventDefault();
    isDragging = true;
    toolbar.classList.add('dragging');
    const rect = toolbar.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    initialLeft = rect.left;
    initialTop = rect.top;
    toolbar.style.right = 'auto';
    toolbar.style.left = initialLeft + 'px';
    toolbar.style.top = initialTop + 'px';
});

document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    let newLeft = initialLeft + (e.clientX - startX);
    let newTop = initialTop + (e.clientY - startY);
    newLeft = Math.max(4, Math.min(newLeft, window.innerWidth - toolbar.offsetWidth - 4));
    newTop = Math.max(4, Math.min(newTop, window.innerHeight - toolbar.offsetHeight - 4));
    toolbar.style.left = newLeft + 'px';
    toolbar.style.top = newTop + 'px';
});

document.addEventListener('mouseup', () => {
    if (isDragging) {
        isDragging = false;
        toolbar.classList.remove('dragging');
        saveAppData();
    }
});

dragHandle.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    isDragging = true;
    toolbar.classList.add('dragging');
    const rect = toolbar.getBoundingClientRect();
    startX = t.clientX;
    startY = t.clientY;
    initialLeft = rect.left;
    initialTop = rect.top;
    toolbar.style.right = 'auto';
    toolbar.style.left = initialLeft + 'px';
    toolbar.style.top = initialTop + 'px';
}, { passive: false });

document.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const t = e.touches[0];
    let newLeft = initialLeft + (t.clientX - startX);
    let newTop = initialTop + (t.clientY - startY);
    newLeft = Math.max(4, Math.min(newLeft, window.innerWidth - toolbar.offsetWidth - 4));
    newTop = Math.max(4, Math.min(newTop, window.innerHeight - toolbar.offsetHeight - 4));
    toolbar.style.left = newLeft + 'px';
    toolbar.style.top = newTop + 'px';
}, { passive: false });

document.addEventListener('touchend', () => {
    if (isDragging) {
        isDragging = false;
        toolbar.classList.remove('dragging');
        saveAppData();
    }
});

// Remove page breaks through their dedicated control (the break itself stays non-editable).
document.addEventListener('click', function(e) {
    const button = e.target.closest('.remove-page-break');
    if (!button) return;
    e.preventDefault();
    e.stopPropagation();
    removePageBreak(button);
});

// ================================================================
// SECTION 28: KEYBOARD SHORTCUTS
// ================================================================
document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
        e.preventDefault();
        toggleEdit();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoAction();
        else undoAction();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveSettings();
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        insertPageBreak();
    }
});

// ================================================================
// SECTION 29: EVENT LISTENERS
// ================================================================
document.addEventListener('focusin', function(e) {
    if (e.target && (e.target.matches('[contenteditable="true"]') || e.target.matches('[data-field]'))) {
        document.querySelectorAll('.editor-active').forEach(el => el.classList.remove('editor-active'));
        e.target.classList.add('editor-active');
        lastFocusedElement = e.target;
        selectedBlockElement = e.target;
        updateContext(e.target);
    }
});

document.addEventListener('click', function(e) {
    const page = document.getElementById('pageContent');
    if (!page || !page.contains(e.target) || e.target.closest('[data-ab-hidden-storage]')) return;
    selectedBlockElement = e.target;
    if (editMode) updateContext(e.target);
    setTimeout(captureEditorInsertionRange, 0);
});

document.addEventListener('selectionchange', captureEditorInsertionRange);

document.addEventListener('mousedown', function(e) {
    const target = e.target;
    if (target.closest('#btnShowHidden, #btnAddQuickSection, #btnAddCustomBox')) captureEditorInsertionRange();
    const isEditable = target.matches('[contenteditable="true"]') ||
        target.matches('[data-field]') ||
        target.closest('[contenteditable="true"]') ||
        target.closest('[data-field]');
    const isToolbar = target.closest('.toolbar');
    if (!isEditable && !isToolbar) {
        updateContext(null);
        document.querySelectorAll('.editor-active').forEach(el => el.classList.remove('editor-active'));
        lastFocusedElement = null;
        selectedBlockElement = null;
    }
});

// Preserve spaces typed at the very beginning of a source-code line.
// Browsers may otherwise collapse/remove leading spaces in contenteditable elements.
document.addEventListener('beforeinput', function(e) {
    const codeEl = e.target.closest?.('.code-content');
    if (!codeEl || !editMode || e.inputType !== 'insertText' || !/^ +$/.test(e.data || '')) return;

    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (!codeEl.contains(range.startContainer)) return;

    const beforeCaret = range.cloneRange();
    beforeCaret.selectNodeContents(codeEl);
    beforeCaret.setEnd(range.startContainer, range.startOffset);
    const linePrefix = (beforeCaret.toString().replace(/\r/g, '').split('\n').pop() || '');
    if (!/^\s*$/.test(linePrefix)) return;

    e.preventDefault();
    range.deleteContents();
    const indent = document.createElement('span');
    indent.className = 'code-leading-indent';
    indent.style.whiteSpace = 'pre';
    indent.textContent = e.data;
    range.insertNode(indent);
    range.setStartAfter(indent);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    codeEl.dispatchEvent(new Event('input', { bubbles: true }));
});

// ==========================================
// PRESERVE ORIGINAL CODE FORMATTING ON PASTE
// ==========================================

document.addEventListener('paste', function(e) {
    
    const codeEl = e.target.closest('.code-content');
    
    // Only apply to source-code blocks in Edit mode
    if (!codeEl || !editMode) return;
    
    const clipboard = e.clipboardData || window.clipboardData;
    
    if (!clipboard) return;
    
    const pastedText = clipboard.getData('text/plain');
    
    if (pastedText === '') return;
    
    // Prevent browser from inserting unwanted HTML formatting
    e.preventDefault();
    
    const selection = window.getSelection();
    
    if (!selection) return;
    
    let range;
    
    if (
        selection.rangeCount &&
        codeEl.contains(selection.anchorNode)
    ) {
        range = selection.getRangeAt(0);
    } else {
        range = document.createRange();
        range.selectNodeContents(codeEl);
        range.collapse(false);
    }
    
    // Insert original plain text without changing indentation
    range.deleteContents();
    
    const textNode = document.createTextNode(
        pastedText.replace(/\r\n?/g, '\n')
    );
    
    range.insertNode(textNode);
    
    // Position cursor after pasted code
    range.setStartAfter(textNode);
    range.collapse(true);
    
    selection.removeAllRanges();
    selection.addRange(range);
    
    // Update line numbers and save history
    codeEl.dispatchEvent(
        new Event('input', { bubbles: true })
    );
    
});

document.addEventListener('input', function(e) {
    if (e.target.classList.contains('code-content')) {
        updateLineNumbersFor(e.target);
    }
    if (e.target && (e.target.matches('[contenteditable="true"]') || e.target.matches('[data-field]'))) {
        saveState();
    }
});

// ================================================================
// SECTION 30: INIT
// ================================================================
function init() {
    populateFontSelectors();
    const hasSavedData = loadAppData();
    if (!hasSavedData) {
        renderAssignment(DEFAULT_MARKDOWN);
    } else {
        const currentContent = document.getElementById('pageContent').innerHTML;
        if (undoStack.length === 0 && currentContent) {
            undoStack = [currentContent];
        }
        setTimeout(() => {
            applyAllStyles();
            applyIOStylesDirect();
            initGaps();
            updatePrintGaps();
            updatePageMargins();
            // Keep the saved pageContent DOM intact. Re-rendering from Markdown here
            // would discard manual page breaks and other DOM-only edits.
        }, 200);
    }
    // Apply the checkbox state on first load too (default: code wrapping ON).
    toggleCodeWrap();
    setTimeout(refreshAllLineNumbers, 250);
    // Always apply margins (both screen padding and @page rule)
    setTimeout(updatePageMargins, 300);
    
    // Re-apply margins just before the browser opens the print dialog
    window.addEventListener('beforeprint', function() {
        updatePageMargins();
    });
    
    console.log('📝 Assignment Editor loaded (Web-Dev mode + Image Upload)');
    console.log('💡 Use 📷 Upload Image to add screenshots to PREVIEW');
    console.log('💡 Page breaks: only from <page-break> in markdown or via button (Ctrl+Shift+P)');
}


window.addEventListener('beforeunload', function() {
    saveAppData();
});

window.onload = init;
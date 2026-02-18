// Global variables
let voices = [];
let recognition;
let isRecording = false;
let historyData = [];
let currentTranscript = '';

// DOM Elements
const voiceSelect = document.getElementById('voice');
const statusDiv = document.getElementById('status');
const stopBtn = document.getElementById('stopBtn');
const infoBtn = document.getElementById('infoBtn');
const textArea = document.getElementById('text');
const splashScreen = document.getElementById('splashScreen');
const appContainer = document.getElementById('appContainer');
const modal = document.getElementById('infoModal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const recordBtn = document.getElementById('recordBtn');
const transcription = document.getElementById('transcription');
const historyList = document.getElementById('historyList');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadHistoryFromStorage();
    createParticles();
    checkDarkMode();
});

// Hide splash screen
setTimeout(() => {
    splashScreen.style.display = 'none';
    appContainer.style.display = 'flex';
}, 3000);

// Load voices
function loadVoices() {
    voices = speechSynthesis.getVoices();
    voiceSelect.innerHTML = '';
    
    if (voices.length === 0) {
        const option = document.createElement('option');
        option.textContent = 'Loading voices...';
        voiceSelect.appendChild(option);
        return;
    }

    voices.forEach((voice, i) => {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = `${voice.name} (${voice.lang})`;
        voiceSelect.appendChild(option);
    });
}

speechSynthesis.onvoiceschanged = loadVoices;
loadVoices();

// Theme Toggle
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    document.querySelector('.sun-icon').style.display = isDark ? 'none' : 'block';
    document.querySelector('.moon-icon').style.display = isDark ? 'block' : 'none';
    localStorage.setItem('darkMode', isDark);
}

function checkDarkMode() {
    const isDark = localStorage.getItem('darkMode') === 'true';
    if (isDark) {
        document.body.classList.add('dark-mode');
        document.querySelector('.sun-icon').style.display = 'none';
        document.querySelector('.moon-icon').style.display = 'block';
    }
}

// Tab Switching
function switchTab(tabName) {
    const tabs = document.querySelectorAll('.tab-content');
    const btns = document.querySelectorAll('.tab-btn');
    
    tabs.forEach(tab => tab.classList.remove('active'));
    btns.forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(tabName + 'Tab').classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Text Statistics
textArea.addEventListener('input', () => {
    const text = textArea.value.trim();
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const wordCount = words.length;
    const charCount = text.length;
    const readTime = Math.ceil(wordCount / 200); // Average reading speed
    
    document.getElementById('wordCount').textContent = `${wordCount} words`;
    document.getElementById('charCount').textContent = `${charCount} characters`;
    document.getElementById('readTime').textContent = `${readTime} min read`;
    
    // Show info button
    checkForInfoButton();
});

// Check for info button display
function checkForInfoButton() {
    const text = textArea.value.trim();
    const wordCount = text.split(/\s+/).length;
    const keyword = extractKeywords(text);
    
    if (text.length > 2) {
        if (wordCount > 30 || text.length > 200) {
            infoBtn.innerHTML = '📝 Want a summary of this text?';
            infoBtn.style.display = 'block';
        } else if (keyword) {
            infoBtn.innerHTML = `ℹ️ Want more information about "${keyword}"?`;
            infoBtn.style.display = 'block';
        } else {
            infoBtn.style.display = 'none';
        }
    } else {
        infoBtn.style.display = 'none';
    }
}

// Extract keywords
function extractKeywords(text) {
    const trimmedText = text.trim();
    
    if (trimmedText.split(/\s+/).length <= 4 && trimmedText.length <= 50) {
        return trimmedText;
    }
    
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were'];
    const words = trimmedText.split(/\s+/);
    
    let potentialName = [];
    for (let i = 0; i < words.length; i++) {
        const word = words[i];
        if (word[0] === word[0].toUpperCase() && 
            word[0] !== word[0].toLowerCase() && 
            !stopWords.includes(word.toLowerCase()) &&
            word.length > 1) {
            potentialName.push(word);
            if (i + 1 < words.length && 
                words[i + 1][0] === words[i + 1][0].toUpperCase() &&
                words[i + 1][0] !== words[i + 1][0].toLowerCase()) {
                continue;
            } else if (potentialName.length > 0) {
                return potentialName.join(' ');
            }
        } else {
            potentialName = [];
        }
    }
    
    const keywords = words.filter(word => 
        word.length > 3 && 
        !stopWords.includes(word.toLowerCase()) &&
        /^[a-zA-Z]+$/.test(word)
    );
    
    if (keywords.length >= 2) {
        return keywords.slice(0, 2).join(' ');
    }
    
    return keywords.length > 0 ? keywords[0] : null;
}

// Templates - REMOVED
// Text transformation
function transformText(type) {
    let text = textArea.value;
    
    switch(type) {
        case 'upper':
            textArea.value = text.toUpperCase();
            break;
        case 'lower':
            textArea.value = text.toLowerCase();
            break;
        case 'title':
            textArea.value = text.replace(/\w\S*/g, txt => 
                txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
            );
            break;
    }
    
    textArea.dispatchEvent(new Event('input'));
}

function clearText() {
    if (confirm('Are you sure you want to clear the text?')) {
        textArea.value = '';
        textArea.dispatchEvent(new Event('input'));
    }
}

function copyText() {
    textArea.select();
    document.execCommand('copy');
    showNotification('Text copied to clipboard! 📋');
}

// Speak function
function speak() {
    const text = textArea.value.trim();
    
    if (!text) {
        showNotification('Please enter some text! ⚠️');
        textArea.classList.add('shake');
        setTimeout(() => textArea.classList.remove('shake'), 500);
        return;
    }

    speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    if (voices[voiceSelect.value]) {
        utterance.voice = voices[voiceSelect.value];
    }
    
    utterance.rate = parseFloat(document.getElementById('rate').value);
    utterance.pitch = parseFloat(document.getElementById('pitch').value);

    utterance.onstart = () => {
        statusDiv.classList.add('speaking');
        stopBtn.disabled = false;
    };

    utterance.onend = () => {
        statusDiv.classList.remove('speaking');
        stopBtn.disabled = true;
        addToHistory(text);
    };

    utterance.onerror = () => {
        statusDiv.classList.remove('speaking');
        stopBtn.disabled = true;
    };

    speechSynthesis.speak(utterance);
}

function stop() {
    speechSynthesis.cancel();
    statusDiv.classList.remove('speaking');
    stopBtn.disabled = true;
}

// Download audio (simulated - browser limitation)
function downloadAudio() {
    const text = textArea.value.trim();
    
    if (!text) {
        showNotification('Please enter some text first! ⚠️');
        return;
    }
    
    // Note: Direct audio download from Web Speech API is not possible
    // We'll download the text instead with instructions
    const content = `Text to Speech - Audio Script
================================

Text Content:
${text}

Voice Settings:
- Voice: ${voices[voiceSelect.value]?.name || 'Default'}
- Speed: ${document.getElementById('rate').value}x
- Pitch: ${document.getElementById('pitch').value}

Instructions:
This is the text script for your audio. To get actual audio:
1. Use the "Speak" button and record system audio using screen recording
2. Or use online TTS services like:
   - naturalreaders.com
   - ttsmp3.com
   - Google Cloud Text-to-Speech

Generated on: ${new Date().toLocaleString()}
================================`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tts_script_${new Date().getTime()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('Text script downloaded! 📝 (Note: Direct audio download is not supported by browsers)');
}

// Voice Recording
// currentTranscript is already declared at the top of the file

function toggleRecording() {
    if (!isRecording) {
        startRecording();
    } else {
        stopRecording();
    }
}

function startRecording() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert('Speech recognition is not supported in your browser. Please use Chrome or Edge.');
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = document.getElementById('speechLang').value;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    currentTranscript = '';
    let hasReceivedResults = false;

    recognition.onstart = () => {
        isRecording = true;
        hasReceivedResults = false;
        recordBtn.classList.add('recording');
        recordBtn.querySelector('.record-text').textContent = 'Stop Recording';
        recordBtn.querySelector('.mic-icon-btn').textContent = '⏹';
        document.querySelector('.record-circle').classList.add('recording');
        transcription.classList.add('active');
        transcription.innerHTML = '<p class="transcription-text">🎤 Listening... Start speaking now!</p>';
        document.getElementById('transcriptionActions').style.display = 'none';
    };

    recognition.onresult = (event) => {
        hasReceivedResults = true;
        let interimTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                currentTranscript += transcript + ' ';
            } else {
                interimTranscript += transcript;
            }
        }
        
        const displayText = currentTranscript + (interimTranscript ? `<span style="color: #999; font-style: italic;">${interimTranscript}</span>` : '');
        transcription.innerHTML = `<p class="transcription-text">${displayText || '🎤 Listening...'}</p>`;
    };

    recognition.onend = () => {
        // Only process the end if we manually stopped
        if (!isRecording) {
            finishRecording(hasReceivedResults);
        } else {
            // If we're still supposed to be recording, restart it
            // This handles the case where recognition stops automatically
            try {
                recognition.start();
            } catch (error) {
                console.error('Error restarting recognition:', error);
                finishRecording(hasReceivedResults);
            }
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        
        // Only show error for actual errors, not for normal stops
        if (event.error !== 'aborted' && event.error !== 'no-speech') {
            showNotification('Error: ' + event.error + ' ⚠️');
        }
        
        // If it's a "no-speech" error but we haven't stopped manually, keep trying
        if (event.error === 'no-speech' && isRecording) {
            try {
                setTimeout(() => {
                    if (isRecording) {
                        recognition.start();
                    }
                }, 100);
            } catch (e) {
                finishRecording(hasReceivedResults);
            }
        } else if (event.error !== 'aborted') {
            finishRecording(hasReceivedResults);
        }
    };

    try {
        recognition.start();
        showNotification('Recording started! 🎤 Please allow microphone access if prompted.');
    } catch (error) {
        console.error('Failed to start recognition:', error);
        showNotification('Failed to start recording ⚠️ Make sure microphone permissions are granted.');
        isRecording = false;
    }
}

function stopRecording() {
    isRecording = false;
    if (recognition) {
        try {
            recognition.stop();
        } catch (error) {
            console.error('Error stopping recognition:', error);
        }
    }
}

function finishRecording(hasResults) {
    isRecording = false;
    recordBtn.classList.remove('recording');
    recordBtn.querySelector('.record-text').textContent = 'Start Recording';
    recordBtn.querySelector('.mic-icon-btn').textContent = '🎤';
    
    if (document.querySelector('.record-circle')) {
        document.querySelector('.record-circle').classList.remove('recording');
    }
    
    if (currentTranscript.trim() && hasResults) {
        transcription.innerHTML = `<p class="transcription-text">${currentTranscript.trim()}</p>`;
        document.getElementById('transcriptionActions').style.display = 'flex';
        showNotification('Recording completed! 🎉');
    } else {
        if (hasResults) {
            // Had some results but they were empty
            transcription.innerHTML = '<p class="transcription-placeholder">Recording stopped. No clear speech detected. Please speak louder or check your microphone.</p>';
        } else {
            // No results at all
            transcription.innerHTML = '<p class="transcription-placeholder">No speech detected. Please check:<br/>• Microphone is connected and working<br/>• Microphone permissions are granted<br/>• You are speaking clearly</p>';
        }
        transcription.classList.remove('active');
        showNotification('No speech detected. Please try again! 🎤');
    }
}

function copyTranscript() {
    const text = currentTranscript.trim();
    
    // Create temporary textarea to copy text
    const tempTextarea = document.createElement('textarea');
    tempTextarea.value = text;
    document.body.appendChild(tempTextarea);
    tempTextarea.select();
    document.execCommand('copy');
    document.body.removeChild(tempTextarea);
    
    showNotification('Text copied to clipboard! 📋');
}

function downloadTranscript() {
    const text = currentTranscript.trim();
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript_${new Date().getTime()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('Transcript downloaded! 💾');
}

function useTranscription() {
    const text = currentTranscript.trim();
    textArea.value = text;
    textArea.dispatchEvent(new Event('input'));
    switchTab('text');
    showNotification('Text added successfully! ✅');
}

// History Management
function addToHistory(text) {
    const historyItem = {
        id: Date.now(),
        text: text,
        date: new Date().toLocaleString(),
        voice: voices[voiceSelect.value]?.name || 'Default'
    };
    
    historyData.unshift(historyItem);
    if (historyData.length > 50) historyData.pop(); // Keep only last 50
    
    saveHistoryToStorage();
    renderHistory();
}

function renderHistory() {
    if (historyData.length === 0) {
        historyList.innerHTML = `
            <div class="empty-history">
                <div class="empty-icon">📭</div>
                <p>No history yet</p>
                <p class="empty-subtitle">Your spoken texts will appear here</p>
            </div>
        `;
        return;
    }
    
    historyList.innerHTML = historyData.map(item => `
        <div class="history-item">
            <div class="history-item-header">
                <span class="history-date">${item.date}</span>
                <div class="history-actions">
                    <button class="history-action-btn replay-btn" onclick="replayHistory(${item.id})">▶ Replay</button>
                    <button class="history-action-btn delete-btn" onclick="deleteHistory(${item.id})">🗑️</button>
                </div>
            </div>
            <div class="history-text">${item.text}</div>
        </div>
    `).join('');
}

function replayHistory(id) {
    const item = historyData.find(h => h.id === id);
    if (item) {
        textArea.value = item.text;
        switchTab('text');
        speak();
    }
}

function deleteHistory(id) {
    historyData = historyData.filter(h => h.id !== id);
    saveHistoryToStorage();
    renderHistory();
    showNotification('History item deleted! 🗑️');
}

function clearHistory() {
    if (confirm('Are you sure you want to clear all history?')) {
        historyData = [];
        saveHistoryToStorage();
        renderHistory();
        showNotification('History cleared! 🗑️');
    }
}

function saveHistoryToStorage() {
    try {
        // Since localStorage is not available, store in memory only
        // In a real environment, this would use localStorage
    } catch (e) {
        console.log('Storage not available');
    }
}

function loadHistoryFromStorage() {
    try {
        // Since localStorage is not available, load from memory only
        renderHistory();
    } catch (e) {
        console.log('Storage not available');
    }
}

// Get More Info or Summary
async function getMoreInfo() {
    const text = textArea.value.trim();
    const wordCount = text.split(/\s+/).length;
    
    modal.style.display = 'block';
    modalBody.innerHTML = '<div class="loader"></div>';
    
    if (wordCount > 30 || text.length > 200) {
        modalTitle.textContent = '📝 Text Summary';
        generateSummary(text);
    } else {
        const keyword = extractKeywords(text);
        modalTitle.textContent = `Information about "${keyword}"`;
        
        try {
            let searchTerm = keyword.replace(/\s+/g, '_');
            let response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(searchTerm)}`);
            
            if (!response.ok) {
                const searchResponse = await fetch(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(keyword)}&limit=1&format=json&origin=*`);
                const searchData = await searchResponse.json();
                
                if (searchData[1] && searchData[1].length > 0) {
                    const articleTitle = searchData[1][0];
                    response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(articleTitle)}`);
                } else {
                    throw new Error('No results found');
                }
            }
            
            if (!response.ok) {
                throw new Error('Information not found');
            }
            
            const data = await response.json();
            
            if (data.extract) {
                let imageHTML = '';
                if (data.thumbnail && data.thumbnail.source) {
                    imageHTML = `<img src="${data.thumbnail.source}" alt="${data.title}" style="max-width: 200px; float: right; margin: 0 0 10px 10px; border-radius: 12px; box-shadow: 0 5px 15px rgba(0,0,0,0.2);">`;
                }
                
                modalBody.innerHTML = `
                    ${imageHTML}
                    <p><strong style="font-size: 20px; color: var(--primary);">${data.title}</strong></p>
                    <p style="margin-top: 15px; line-height: 1.8;">${data.extract}</p>
                    ${data.content_urls && data.content_urls.desktop ? 
                        `<p style="margin-top: 20px; clear: both;"><a href="${data.content_urls.desktop.page}" target="_blank" style="color: var(--primary); text-decoration: none; font-weight: 600; background: rgba(102, 126, 234, 0.1); padding: 10px 20px; border-radius: 8px; display: inline-block;">📖 Read full article on Wikipedia →</a></p>` 
                        : ''}
                `;
            } else {
                throw new Error('No content available');
            }
        } catch (error) {
            modalBody.innerHTML = `
                <p style="color: var(--danger); font-weight: 600;">❌ Could not fetch information about "${keyword}"</p>
                <p style="margin-top: 15px;">This might happen if:</p>
                <ul style="margin-left: 20px; margin-top: 10px; line-height: 1.8;">
                    <li>The name or term is spelled differently</li>
                    <li>No Wikipedia article exists for this topic</li>
                    <li>Network connection issue</li>
                </ul>
                <p style="margin-top: 20px;">🔍 Try searching on:</p>
                <div style="margin-top: 10px; display: flex; gap: 10px; flex-wrap: wrap;">
                    <a href="https://www.google.com/search?q=${encodeURIComponent(keyword)}" target="_blank" style="color: white; background: var(--bg-gradient); text-decoration: none; font-weight: 600; padding: 10px 20px; border-radius: 8px; display: inline-block;">Google →</a>
                    <a href="https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(keyword)}" target="_blank" style="color: white; background: var(--bg-gradient); text-decoration: none; font-weight: 600; padding: 10px 20px; border-radius: 8px; display: inline-block;">Wikipedia Search →</a>
                </div>
            `;
        }
    }
}

// Generate Summary
function generateSummary(text) {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const wordCount = text.split(/\s+/).length;
    const charCount = text.length;
    
    const summaryLength = sentences.length > 3 ? 3 : sentences.length;
    const summary = sentences.slice(0, summaryLength).join(' ');
    
    const importantWords = ['important', 'significant', 'main', 'key', 'essential', 'critical', 'major', 'primary'];
    const keyPoints = sentences.filter(sentence => 
        importantWords.some(word => sentence.toLowerCase().includes(word))
    ).slice(0, 3);
    
    let keyPointsHTML = '';
    if (keyPoints.length > 0) {
        keyPointsHTML = `
            <div style="margin-top: 20px; padding: 20px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(56, 239, 125, 0.1)); border-radius: 12px; border-left: 4px solid var(--primary);">
                <strong style="color: var(--primary); font-size: 16px;">🔑 Key Points:</strong>
                <ul style="margin-top: 12px; margin-left: 20px; line-height: 2;">
                    ${keyPoints.map(point => `<li style="margin-bottom: 10px;">${point.trim()}</li>`).join('')}
                </ul>
            </div>
        `;
    }
    
    modalBody.innerHTML = `
        <div style="background: linear-gradient(135deg, rgba(56, 239, 125, 0.15), rgba(17, 153, 142, 0.15)); padding: 20px; border-radius: 12px; margin-bottom: 20px; border-left: 4px solid var(--accent);">
            <strong style="color: var(--accent); font-size: 16px;">📊 Text Statistics:</strong>
            <div style="margin-top: 15px; display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 15px;">
                <div style="text-align: center; padding: 12px; background: var(--bg-white); border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                    <div style="font-size: 24px; font-weight: 700; color: var(--primary);">${wordCount}</div>
                    <div style="font-size: 12px; color: var(--text-secondary); margin-top: 4px;">Words</div>
                </div>
                <div style="text-align: center; padding: 12px; background: var(--bg-white); border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                    <div style="font-size: 24px; font-weight: 700; color: var(--accent);">${charCount}</div>
                    <div style="font-size: 12px; color: var(--text-secondary); margin-top: 4px;">Characters</div>
                </div>
                <div style="text-align: center; padding: 12px; background: var(--bg-white); border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                    <div style="font-size: 24px; font-weight: 700; color: var(--secondary);">${sentences.length}</div>
                    <div style="font-size: 12px; color: var(--text-secondary); margin-top: 4px;">Sentences</div>
                </div>
            </div>
        </div>
        
        <div style="margin-top: 20px;">
            <strong style="color: var(--primary); font-size: 18px; display: flex; align-items: center; gap: 8px;">📋 Summary</strong>
            <p style="margin-top: 15px; line-height: 2; color: var(--text-primary); background: var(--bg-light); padding: 20px; border-radius: 12px; border-left: 4px solid var(--primary);">${summary}</p>
        </div>
        
        ${keyPointsHTML}
        
        <div style="margin-top: 25px; padding: 18px; background: linear-gradient(135deg, rgba(255, 152, 0, 0.15), rgba(255, 193, 7, 0.15)); border-radius: 12px; border-left: 4px solid var(--warning);">
            <strong style="color: var(--warning); display: flex; align-items: center; gap: 8px;">💡 <span>Tip</span></strong>
            <p style="margin-top: 10px; line-height: 1.8; color: var(--text-primary);">This is an automatic summary based on the first few sentences and key points. For detailed analysis, consider using AI tools or manual summarization.</p>
        </div>
    `;
}

// Modal functions
function closeModal() {
    modal.style.display = 'none';
}

window.onclick = (event) => {
    if (event.target === modal) {
        modal.style.display = 'none';
    }
};

// Notification system
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: var(--bg-gradient);
        color: white;
        padding: 15px 25px;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        z-index: 10000;
        font-weight: 600;
        animation: slideInRight 0.4s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.4s ease-out';
        setTimeout(() => notification.remove(), 400);
    }, 3000);
}

// Floating particles animation
function createParticles() {
    const particles = document.getElementById('particles');
    const colors = ['#667eea', '#764ba2', '#11998e', '#38ef7d', '#f093fb', '#f5576c'];
    
    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        const size = Math.random() * 6 + 2;
        const color = colors[Math.floor(Math.random() * colors.length)];
        const left = Math.random() * 100;
        const animationDuration = Math.random() * 20 + 10;
        const animationDelay = Math.random() * 5;
        
        particle.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            background: ${color};
            border-radius: 50%;
            left: ${left}%;
            top: -10px;
            opacity: ${Math.random() * 0.5 + 0.2};
            animation: particleFall ${animationDuration}s linear ${animationDelay}s infinite;
        `;
        
        particles.appendChild(particle);
    }
}

// Add particle animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes particleFall {
        0% {
            transform: translateY(-10px) rotate(0deg);
            opacity: 0;
        }
        10% {
            opacity: 1;
        }
        90% {
            opacity: 1;
        }
        100% {
            transform: translateY(100vh) rotate(360deg);
            opacity: 0;
        }
    }
    
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl + Enter to speak
    if (e.ctrlKey && e.key === 'Enter') {
        speak();
    }
    
    // Escape to close modal
    if (e.key === 'Escape' && modal.style.display === 'block') {
        closeModal();
    }
    
    // Ctrl + Shift + R to start/stop recording
    if (e.ctrlKey && e.shiftKey && e.key === 'R') {
        e.preventDefault();
        switchTab('record');
        toggleRecording();
    }
    
    // Ctrl + H to view history
    if (e.ctrlKey && e.key === 'h') {
        e.preventDefault();
        switchTab('history');
    }
});

// Welcome message
setTimeout(() => {
    if (textArea.value === '') {
        showNotification('Welcome! Start typing to convert text to speech 🎙️');
    }
}, 3500);
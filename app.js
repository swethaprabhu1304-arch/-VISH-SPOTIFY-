/* ==========================================================================
   SPOTIFY AUDIO VISUALIZER - ENGINE & CORE INTERACTIVE LOGIC
   ========================================================================== */

// --- Global Application State ---
const state = {
    audioCtx: null,
    analyser: null,
    audioSource: null,
    dataArray: null,
    bufferLength: 0,
    isPlaying: false,
    currentVisualizerMode: 'circle', // circle, bars, grid, tempest
    currentTheme: 'emerald',
    sensitivity: 5,
    smoothing: 0.8,
    playlist: [
        {
            title: 'Oorum Blood',
            artist: 'Cloudinary Stream',
            src: 'https://res.cloudinary.com/dxogmx0lt/video/upload/v1779251276/Oorum_Blood_damypn.mp3',
            cover: 'album_art.png'
        },
        {
            title: 'Dheema',
            artist: 'Cloudinary Stream',
            src: 'https://res.cloudinary.com/dxogmx0lt/video/upload/v1779251197/Dheema_no1cic.mp3',
            cover: 'album_art.png'
        },
        {
            title: 'Enakenna Yaarum Illaye',
            artist: 'Cloudinary Stream',
            src: 'https://res.cloudinary.com/dxogmx0lt/video/upload/v1779251197/Enakenna_Yaarum_Illaye_crpf6h.mp3',
            cover: 'album_art.png'
        },
        {
            title: 'Singari',
            artist: 'Cloudinary Stream',
            src: 'https://res.cloudinary.com/dxogmx0lt/video/upload/v1779251623/Singari_rwl95l.mp3',
            cover: 'album_art.png'
        },
        {
            title: 'Nallaru Po',
            artist: 'Cloudinary Stream',
            src: 'https://res.cloudinary.com/dxogmx0lt/video/upload/v1779251625/Nallaru_Po_qc5yam.mp3',
            cover: 'album_art.png'
        }
    ],
    currentTrackIndex: 0,
    isShuffle: false,
    isRepeat: false,
    isMuted: false,
    prevVolume: 0.7,
    particles: []
};

// --- DOM Elements Cache ---
const el = {
    audio: document.getElementById('mainAudio'),
    canvas: document.getElementById('visualizerCanvas'),
    canvasContainer: document.getElementById('canvasContainer'),
    entranceOverlay: document.getElementById('entranceOverlay'),
    enterBtn: document.getElementById('enterBtn'),
    
    // Playback Controls
    playPauseBtn: document.getElementById('playPauseBtn'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    shuffleBtn: document.getElementById('shuffleBtn'),
    repeatBtn: document.getElementById('repeatBtn'),
    likeBtn: document.getElementById('likeBtn'),
    
    // Progress Bar Elements
    progressWrapper: document.getElementById('progressWrapper'),
    progressBarFill: document.getElementById('progressBarFill'),
    progressHandle: document.getElementById('progressHandle'),
    currentTime: document.getElementById('currentTime'),
    totalDuration: document.getElementById('totalDuration'),
    
    // Volume Elements
    volumeBtn: document.getElementById('volumeBtn'),
    volumeSliderWrapper: document.getElementById('volumeSliderWrapper'),
    volumeSliderFill: document.getElementById('volumeSliderFill'),
    volumeSliderHandle: document.getElementById('volumeSliderHandle'),
    
    // Visualizer Settings & Themes
    sensitivityRange: document.getElementById('sensitivityRange'),
    sensitivityValue: document.getElementById('sensitivityValue'),
    smoothingRange: document.getElementById('smoothingRange'),
    smoothingValue: document.getElementById('smoothingValue'),
    themeButtons: document.querySelectorAll('.theme-btn'),
    visTabs: document.querySelectorAll('.vis-tab'),
    
    // Text Display
    displayTrackTitle: document.getElementById('displayTrackTitle'),
    cardTrackTitle: document.getElementById('cardTrackTitle'),
    cardTrackArtist: document.getElementById('cardTrackArtist'),
    footerTrackTitle: document.getElementById('footerTrackTitle'),
    footerTrackArtist: document.getElementById('footerTrackArtist'),
    footerAlbumArt: document.getElementById('footerAlbumArt'),
    spinningVinyl: document.getElementById('spinningVinyl'),
    pulseIndicator: document.getElementById('pulseIndicator'),
    floatingCard: document.getElementById('floatingCard'),
    
    // Playlists & Uploaders
    playlistSongs: document.getElementById('playlistSongs'),
    audioUploader: document.getElementById('audioUploader'),
    uploadTriggerBtn: document.getElementById('uploadTriggerBtn'),
    
    // Overlays & Lyrics
    lyricsBody: document.getElementById('lyricsBody'),
    lyricLines: document.querySelectorAll('.lyric-line'),
    lyricTime: document.getElementById('lyricTime'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    footerFullscreenBtn: document.getElementById('footerFullscreenBtn'),
    ambientGlow: document.getElementById('ambientGlow'),
    ambientGlowSecondary: document.getElementById('ambientGlowSecondary')
};

// Canvas 2D Drawing Context
const ctx = el.canvas.getContext('2d');

// --- Audio System Functions ---

/**
 * Initializes the Web Audio API Context and nodes (only once).
 */
function initAudio() {
    if (!state.audioCtx) {
        state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume();
    }

    if (!state.audioSource) {
        // Set crossOrigin to anonymous so we can analyze the external URL without CORS violations
        el.audio.crossOrigin = "anonymous";
        
        state.audioSource = state.audioCtx.createMediaElementSource(el.audio);
        state.analyser = state.audioCtx.createAnalyser();
        
        // Connect nodes
        state.audioSource.connect(state.analyser);
        state.analyser.connect(state.audioCtx.destination);
        
        // FFT Size - 512 gives 256 frequency bins (nice spectrum detail for Canvas)
        state.analyser.fftSize = 512;
        state.bufferLength = state.analyser.frequencyBinCount;
        state.dataArray = new Uint8Array(state.bufferLength);
        
        // Initialize particle field for particle mode
        initParticles(120);
    }
    
    // Set smoothing factor
    state.analyser.smoothingTimeConstant = state.smoothing;
}

/**
 * Loads a track by playlist index.
 */
function loadTrack(index) {
    const track = state.playlist[index];
    el.audio.src = track.src;
    el.audio.load();
    
    // Update track names in UI
    el.displayTrackTitle.textContent = track.title;
    el.cardTrackTitle.textContent = track.title;
    el.cardTrackArtist.textContent = track.artist;
    el.footerTrackTitle.textContent = track.title;
    el.footerTrackArtist.textContent = track.artist;
    
    // Art update
    el.footerAlbumArt.src = track.cover;
    el.spinningVinyl.src = track.cover;
    
    // Reset Progress Bar
    updateProgressDisplay(0, 0);
    
    // Re-render playlist indicator
    renderPlaylist();
    
    if (state.isPlaying) {
        el.audio.play().catch(err => {
            console.log("Audio play blocked: requires user interaction.", err);
            togglePlayState(false);
        });
    }
}

/**
 * Plays/Pauses the audio stream.
 */
function togglePlay() {
    initAudio(); // Safe to invoke multiple times

    if (state.isPlaying) {
        el.audio.pause();
        togglePlayState(false);
    } else {
        el.audio.play()
            .then(() => togglePlayState(true))
            .catch(err => {
                console.error("Audio playback error. This is commonly a CORS or network issue. Fallback to file uploading.", err);
                alert("Audio stream could not be loaded directly due to CORS restrictions or network delay. Please use the '+' icon on the playlist sidebar to upload a local MP3 file for full audio and visualization analysis.");
            });
    }
}

function togglePlayState(play) {
    state.isPlaying = play;
    if (play) {
        el.playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
        el.playPauseBtn.style.transform = 'scale(1.08)';
        el.spinningVinyl.classList.remove('paused');
        el.spinningVinyl.classList.add('spin-vinyl');
    } else {
        el.playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
        el.playPauseBtn.style.transform = 'scale(1)';
        el.spinningVinyl.classList.add('paused');
    }
}

// --- Visualizer Particle System ---

function initParticles(count) {
    state.particles = [];
    for (let i = 0; i < count; i++) {
        state.particles.push({
            x: Math.random() * el.canvas.width,
            y: Math.random() * el.canvas.height,
            size: Math.random() * 4 + 1,
            speedX: (Math.random() - 0.5) * 1.5,
            speedY: (Math.random() - 0.5) * 1.5,
            color: getThemeAccentColor(),
            alpha: Math.random() * 0.5 + 0.3,
            angle: Math.random() * Math.PI * 2,
            distance: Math.random() * 150 + 50
        });
    }
}

// Get the current active color from the DOM elements
function getThemeAccentColor() {
    return getComputedStyle(document.body).getPropertyValue('--accent-color').trim() || '#1db954';
}

function getThemeAccentGlow() {
    return getComputedStyle(document.body).getPropertyValue('--accent-glow').trim() || 'rgba(29, 185, 84, 0.4)';
}

function getThemeTextPrimary() {
    return getComputedStyle(document.body).getPropertyValue('--text-primary').trim() || '#ffffff';
}

function getThemeBgSecondary() {
    return getComputedStyle(document.body).getPropertyValue('--bg-secondary').trim() || '#121212';
}

// --- Canvas Rendering Loop ---

function startVisualizerLoop() {
    requestAnimationFrame(renderLoop);
}

function renderLoop() {
    requestAnimationFrame(renderLoop);
    
    // Clear canvas
    ctx.clearRect(0, 0, el.canvas.width, el.canvas.height);
    
    // Gather frequency data if audio is active
    if (state.analyser) {
        state.analyser.getByteFrequencyData(state.dataArray);
    } else {
        // Fallback dummy visual data if audio is not initialized yet
        state.dataArray = new Uint8Array(128).map((_, i) => Math.sin(Date.now() * 0.003 + i * 0.1) * 30 + 40);
    }
    
    // Audio processing variables
    let bassSum = 0;
    let midSum = 0;
    let trebleSum = 0;
    
    const len = state.dataArray.length;
    for (let i = 0; i < len; i++) {
        const val = state.dataArray[i];
        if (i < len * 0.15) bassSum += val;
        else if (i < len * 0.6) midSum += val;
        else trebleSum += val;
    }
    
    const bassAvg = (bassSum / (len * 0.15)) * (state.sensitivity / 5);
    const midAvg = (midSum / (len * 0.45)) * (state.sensitivity / 5);
    const trebleAvg = (trebleSum / (len * 0.4)) * (state.sensitivity / 5);
    
    // Pulse elements in UI with beat
    const pulseFactor = 1 + (bassAvg / 255) * 0.12;
    el.spinningVinyl.style.transform = `scale(${pulseFactor})`;
    el.floatingCard.style.boxShadow = `0 15px 35px rgba(0,0,0,0.4), 0 0 ${bassAvg * 0.15}px ${getThemeAccentGlow()}`;
    
    // Expand ambient lighting
    const ambientScale = 1 + (bassAvg / 255) * 0.25;
    el.ambientGlow.style.transform = `scale(${ambientScale})`;
    el.ambientGlowSecondary.style.transform = `scale(${ambientScale * 0.9})`;
    
    // Pulse indicator dot in floating card
    el.pulseIndicator.style.transform = `scale(${1 + (trebleAvg / 255) * 0.8})`;
    el.pulseIndicator.style.opacity = `${0.3 + (trebleAvg / 255) * 0.7}`;

    // Select drawing visualizer algorithm
    switch (state.currentVisualizerMode) {
        case 'circle':
            drawCircularPulse(bassAvg, midAvg, trebleAvg);
            break;
        case 'bars':
            drawNeonBars();
            break;
        case 'grid':
            drawCyberGrid(bassAvg, midAvg);
            break;
        case 'tempest':
            drawParticleTempest(bassAvg, midAvg, trebleAvg);
            break;
    }
}

// 1. Circular Pulse Visualizer
function drawCircularPulse(bass, mid, treble) {
    const cx = el.canvas.width / 2;
    const cy = el.canvas.height / 2;
    const baseRadius = Math.min(el.canvas.width, el.canvas.height) * 0.22 + bass * 0.18;
    
    // Dynamic background visual rings
    ctx.shadowBlur = 0;
    ctx.strokeStyle = getThemeAccentGlow();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius + 30 + mid * 0.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = getThemeAccentGlow();
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius + 60 + treble * 0.3, 0, Math.PI * 2);
    ctx.stroke();

    // Waveform radial spikes
    const accent = getThemeAccentColor();
    ctx.shadowBlur = 15;
    ctx.shadowColor = accent;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    
    const numPoints = 140;
    ctx.beginPath();
    for (let i = 0; i < numPoints; i++) {
        // Map index to sound frequency arrays
        const dataIdx = Math.floor((i / numPoints) * (state.bufferLength * 0.75));
        const amplitude = state.dataArray ? state.dataArray[dataIdx] * (state.sensitivity / 5) * 0.55 : 30;
        
        const angle = (i / numPoints) * Math.PI * 2;
        const radOut = baseRadius + amplitude;
        
        const x1 = cx + Math.cos(angle) * baseRadius;
        const y1 = cy + Math.sin(angle) * baseRadius;
        const x2 = cx + Math.cos(angle) * radOut;
        const y2 = cy + Math.sin(angle) * radOut;
        
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
}

// 2. Neon Frequency Bars with rounded edges and sliding peaks
let barPeaks = []; // Stores current high peaks of vertical bars
function drawNeonBars() {
    const numBars = 48;
    const barWidth = (el.canvas.width / numBars) * 0.75;
    const barGap = (el.canvas.width / numBars) * 0.25;
    const accent = getThemeAccentColor();
    
    ctx.shadowBlur = 12;
    ctx.shadowColor = accent;
    ctx.fillStyle = accent;
    
    for (let i = 0; i < numBars; i++) {
        // Logarithmic grouping of index to highlight mids & trebles beautifully
        const logIdx = Math.floor(Math.pow(i / numBars, 1.5) * (state.bufferLength * 0.7));
        const amplitude = state.dataArray ? state.dataArray[logIdx] * (state.sensitivity / 5) * 1.15 : 20;
        
        const h = Math.max(8, amplitude);
        const x = i * (barWidth + barGap) + barGap / 2;
        const y = el.canvas.height - h - 10;
        
        // Draw primary audio bar
        drawRoundedRect(ctx, x, y, barWidth, h, 6);
        ctx.fill();
        
        // Manage Peak indicator dropping
        if (barPeaks[i] === undefined || h > barPeaks[i]) {
            barPeaks[i] = h;
        } else {
            barPeaks[i] -= 2.2; // Slow dropping gravity
        }
        
        if (barPeaks[i] < 8) barPeaks[i] = 8;
        
        // Draw floating peak dot
        ctx.fillStyle = getThemeTextPrimary();
        ctx.shadowBlur = 5;
        ctx.shadowColor = '#fff';
        drawRoundedRect(ctx, x, el.canvas.height - barPeaks[i] - 15, barWidth, 3, 1.5);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 12;
    }
    ctx.shadowBlur = 0;
}

// Rounded rectangle helper
function drawRoundedRect(ctx, x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// 3. Cyber Retro Grid Perspective warp
let gridScroll = 0;
function drawCyberGrid(bass, mid) {
    const cx = el.canvas.width / 2;
    const vanishingY = el.canvas.height * 0.25;
    
    // Draw horizon glowing divider
    ctx.shadowBlur = 20;
    ctx.shadowColor = getThemeAccentColor();
    ctx.strokeStyle = getThemeAccentColor();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, vanishingY);
    ctx.lineTo(el.canvas.width, vanishingY);
    ctx.stroke();
    
    // Draw neon sunset backglow
    const gradient = ctx.createLinearGradient(0, 0, 0, vanishingY);
    gradient.addColorStop(0, getThemeBgSecondary());
    gradient.addColorStop(1, getThemeAccentGlow());
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, el.canvas.width, vanishingY);
    
    // Draw grid wires
    ctx.shadowBlur = 0;
    ctx.strokeStyle = getThemeAccentGlow();
    ctx.lineWidth = 1;
    
    // Perspective vertical lines coming out from vanishing point
    const numVerticals = 20;
    for (let i = 0; i <= numVerticals; i++) {
        const xPercent = i / numVerticals;
        const targetX = xPercent * el.canvas.width;
        
        ctx.beginPath();
        ctx.moveTo(cx + (targetX - cx) * 0.05, vanishingY);
        ctx.lineTo(targetX, el.canvas.height);
        ctx.stroke();
    }
    
    // Speed of forward flow tied to the bass intensity
    gridScroll += 1.2 + (bass / 255) * 5;
    if (gridScroll > 50) gridScroll = 0;
    
    // Horizontal lines scrolling forward
    const numHorizontals = 12;
    for (let i = 0; i < numHorizontals; i++) {
        const progress = ((i * 50 + gridScroll) / 600);
        // Exponential scale factor to simulate 3D distance
        const y = vanishingY + Math.pow(progress, 2.5) * (el.canvas.height - vanishingY);
        
        if (y > vanishingY) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(el.canvas.width, y);
            ctx.stroke();
        }
    }
    
    // Futuristic glowing equalizer lines on both borders matching frequency spectrum
    const borderPoints = 25;
    ctx.lineWidth = 4;
    ctx.strokeStyle = getThemeAccentColor();
    ctx.shadowBlur = 10;
    ctx.shadowColor = getThemeAccentColor();
    
    // Left Equalizer Wire
    ctx.beginPath();
    for (let i = 0; i < borderPoints; i++) {
        const y = vanishingY + (i / borderPoints) * (el.canvas.height - vanishingY);
        const dataIdx = Math.floor((i / borderPoints) * (state.bufferLength * 0.45));
        const amplitude = state.dataArray ? state.dataArray[dataIdx] * (state.sensitivity / 5) * 0.5 : 20;
        
        if (i === 0) ctx.moveTo(amplitude, y);
        else ctx.lineTo(amplitude, y);
    }
    ctx.stroke();
    
    // Right Equalizer Wire
    ctx.beginPath();
    for (let i = 0; i < borderPoints; i++) {
        const y = vanishingY + (i / borderPoints) * (el.canvas.height - vanishingY);
        const dataIdx = Math.floor((i / borderPoints) * (state.bufferLength * 0.45));
        const amplitude = state.dataArray ? state.dataArray[dataIdx] * (state.sensitivity / 5) * 0.5 : 20;
        
        if (i === 0) ctx.moveTo(el.canvas.width - amplitude, y);
        else ctx.lineTo(el.canvas.width - amplitude, y);
    }
    ctx.stroke();
    
    ctx.shadowBlur = 0;
}

// 4. Particle Tempest Field
function drawParticleTempest(bass, mid, treble) {
    const cx = el.canvas.width / 2;
    const cy = el.canvas.height / 2;
    
    // Speed multiplier scales up with bass drops
    const speedMult = 1.0 + (bass / 255) * 4.5;
    
    state.particles.forEach(p => {
        // Orbit speed increases dynamically
        p.angle += p.speedX * 0.02 * speedMult;
        
        // Move outwards from center radially
        p.distance += (p.speedY * 0.8 * speedMult);
        
        // Draw responsive sizing
        const responsiveSize = Math.max(1, p.size * (1 + (mid / 255) * 1.5));
        
        p.x = cx + Math.cos(p.angle) * p.distance;
        p.y = cy + Math.sin(p.angle) * p.distance;
        
        // Dynamic glow of individual stars
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha * (0.3 + (treble / 255) * 0.7);
        ctx.shadowBlur = (treble / 255) * 15;
        ctx.shadowColor = p.color;
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, responsiveSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Recalculate particles that fly out of view
        if (p.x < 0 || p.x > el.canvas.width || p.y < 0 || p.y > el.canvas.height || p.distance > Math.max(el.canvas.width, el.canvas.height) * 0.8) {
            p.distance = Math.random() * 60 + 5;
            p.angle = Math.random() * Math.PI * 2;
            p.alpha = Math.random() * 0.5 + 0.3;
            p.color = getThemeAccentColor();
        }
    });
    
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;
}

// --- Player Interface Management ---

/**
 * Renders the sidebar custom Playlist.
 */
function renderPlaylist() {
    el.playlistSongs.innerHTML = '';
    
    state.playlist.forEach((track, i) => {
        const isActive = i === state.currentTrackIndex;
        
        const playlistItem = document.createElement('div');
        playlistItem.className = `playlist-item ${isActive ? 'active' : ''}`;
        playlistItem.setAttribute('data-index', i);
        
        playlistItem.innerHTML = `
            <div class="item-img-container">
                <img src="${track.cover}" alt="Album Cover" class="item-img">
                <div class="item-play-overlay">
                    <i class="fas ${isActive && state.isPlaying ? 'fa-pause' : 'fa-play'}"></i>
                </div>
            </div>
            <div class="item-details">
                <span class="item-title">${track.title}</span>
                <span class="item-artist">${track.artist}</span>
            </div>
            <div class="item-wave-indicator" style="${isActive && state.isPlaying ? 'display: flex;' : 'display: none;'}">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
        
        playlistItem.addEventListener('click', () => {
            if (state.currentTrackIndex === i) {
                togglePlay();
            } else {
                state.currentTrackIndex = i;
                togglePlayState(true);
                loadTrack(i);
            }
        });
        
        el.playlistSongs.appendChild(playlistItem);
    });
}

/**
 * Custom Seeking Playback Progress bar updates.
 */
function handleProgressBarClick(e) {
    if (!el.audio.duration) return;
    
    const rect = el.progressWrapper.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    
    el.audio.currentTime = percent * el.audio.duration;
    updateProgressDisplay(el.audio.currentTime, el.audio.duration);
}

function updateProgressDisplay(current, duration) {
    if (!duration) {
        el.currentTime.textContent = '0:00';
        el.totalDuration.textContent = '0:00';
        el.progressBarFill.style.width = '0%';
        el.progressHandle.style.left = '0%';
        return;
    }
    
    // Timeline timestamps formats (mm:ss)
    el.currentTime.textContent = formatTime(current);
    el.totalDuration.textContent = formatTime(duration);
    
    const percent = (current / duration) * 100;
    el.progressBarFill.style.width = `${percent}%`;
    el.progressHandle.style.left = `${percent}%`;
    
    // Manage dynamic scrolling lyrics matching timestamp
    updateLyrics(current);
}

function formatTime(secs) {
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    return `${mins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
}

// Custom volume slide trigger
function handleVolumeSliderClick(e) {
    const rect = el.volumeSliderWrapper.getBoundingClientRect();
    let percent = (e.clientX - rect.left) / rect.width;
    percent = Math.max(0, Math.min(1, percent));
    
    state.isMuted = false;
    state.prevVolume = percent;
    el.audio.volume = percent;
    
    updateVolumeSlider(percent);
}

function updateVolumeSlider(volumePercent) {
    const pct = volumePercent * 100;
    el.volumeSliderFill.style.width = `${pct}%`;
    el.volumeSliderHandle.style.left = `${pct}%`;
    
    // Dynamic FontAwesome Icons
    if (volumePercent === 0) {
        el.volumeBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
    } else if (volumePercent < 0.4) {
        el.volumeBtn.innerHTML = '<i class="fas fa-volume-down"></i>';
    } else {
        el.volumeBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
    }
}

function toggleMute() {
    if (state.isMuted) {
        el.audio.volume = state.prevVolume;
        state.isMuted = false;
        updateVolumeSlider(state.prevVolume);
    } else {
        state.prevVolume = el.audio.volume;
        el.audio.volume = 0;
        state.isMuted = true;
        updateVolumeSlider(0);
    }
}

// --- Dynamic Lyric Sync System ---

function updateLyrics(time) {
    el.lyricTime.textContent = formatTime(time);
    
    const lines = el.lyricsBody.querySelectorAll('.lyric-line');
    let activeIndex = -1;
    
    for (let i = 0; i < lines.length; i++) {
        const lineTime = parseInt(lines[i].getAttribute('data-time'), 10);
        if (time >= lineTime) {
            activeIndex = i;
        } else {
            break;
        }
    }
    
    if (activeIndex !== -1) {
        lines.forEach((line, idx) => {
            if (idx === activeIndex) {
                if (!line.classList.contains('active')) {
                    line.classList.add('active');
                    // Scroll lyrics container smoothly to focus active line
                    el.lyricsBody.scrollTop = line.offsetTop - el.lyricsBody.offsetTop - 30;
                }
            } else {
                line.classList.remove('active');
            }
        });
    }
}

// --- Responsive Fullscreen Toggle ---

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        el.canvasContainer.requestFullscreen()
            .then(() => {
                el.canvas.classList.add('fullscreen-canvas');
                resizeCanvas();
            })
            .catch(err => {
                console.error("Fullscreen request failed.", err);
            });
    } else {
        document.exitFullscreen();
    }
}

// --- Theme Style Modifiers ---

function changeTheme(themeName) {
    // Modify body tags
    document.body.className = `theme-${themeName}`;
    state.currentTheme = themeName;
    
    // Sync buttons active state
    el.themeButtons.forEach(btn => {
        if (btn.getAttribute('data-theme') === themeName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Remap particles base color
    state.particles.forEach(p => {
        p.color = getThemeAccentColor();
    });

    // Re-scale canvas with a short delay to account for CSS layout transitions
    setTimeout(resizeCanvas, 500);
}


// --- Dynamic Setup Event Listeners ---

function initEventListeners() {
    // Entrance launch click
    el.enterBtn.addEventListener('click', () => {
        initAudio();
        el.entranceOverlay.classList.add('hidden');
        togglePlay();
    });
    
    // Primary custom Play controls
    el.playPauseBtn.addEventListener('click', togglePlay);
    
    // Skip next/prev playlist controls
    el.prevBtn.addEventListener('click', () => {
        let idx = state.currentTrackIndex - 1;
        if (idx < 0) idx = state.playlist.length - 1;
        state.currentTrackIndex = idx;
        loadTrack(idx);
    });
    
    el.nextBtn.addEventListener('click', () => {
        let idx = state.currentTrackIndex + 1;
        if (idx >= state.playlist.length) idx = 0;
        state.currentTrackIndex = idx;
        loadTrack(idx);
    });
    
    el.shuffleBtn.addEventListener('click', () => {
        state.isShuffle = !state.isShuffle;
        el.shuffleBtn.classList.toggle('active', state.isShuffle);
    });
    
    el.repeatBtn.addEventListener('click', () => {
        state.isRepeat = !state.isRepeat;
        el.repeatBtn.classList.toggle('active', state.isRepeat);
        el.audio.loop = state.isRepeat;
    });

    el.likeBtn.addEventListener('click', () => {
        el.likeBtn.classList.toggle('liked');
        const isLiked = el.likeBtn.classList.contains('liked');
        el.likeBtn.innerHTML = isLiked ? '<i class="fas fa-heart"></i>' : '<i class="far fa-heart"></i>';
    });

    // Time/Progress updating
    el.audio.addEventListener('timeupdate', () => {
        updateProgressDisplay(el.audio.currentTime, el.audio.duration);
    });
    
    el.audio.addEventListener('loadedmetadata', () => {
        updateProgressDisplay(0, el.audio.duration);
    });

    el.audio.addEventListener('ended', () => {
        if (state.isRepeat) {
            el.audio.play();
        } else if (state.isShuffle) {
            // Pick a random track index
            const randIdx = Math.floor(Math.random() * state.playlist.length);
            state.currentTrackIndex = randIdx;
            loadTrack(randIdx);
        } else {
            // Auto skip next track
            let idx = state.currentTrackIndex + 1;
            if (idx >= state.playlist.length) {
                idx = 0;
                togglePlayState(false);
            }
            state.currentTrackIndex = idx;
            loadTrack(idx);
        }
    });
    
    // Timeline seeking progress bar
    el.progressWrapper.addEventListener('click', handleProgressBarClick);
    
    // Volume sliding hooks
    el.volumeBtn.addEventListener('click', toggleMute);
    el.volumeSliderWrapper.addEventListener('click', handleVolumeSliderClick);
    
    // Sensitivity and smoothing variables sliders
    el.sensitivityRange.addEventListener('input', (e) => {
        state.sensitivity = parseFloat(e.target.value);
        el.sensitivityValue.textContent = state.sensitivity;
    });
    
    el.smoothingRange.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        state.smoothing = val / 100;
        el.smoothingValue.textContent = state.smoothing;
        if (state.analyser) {
            state.analyser.smoothingTimeConstant = state.smoothing;
        }
    });
    
    // Fullscreen listeners
    el.fullscreenBtn.addEventListener('click', toggleFullscreen);
    el.footerFullscreenBtn.addEventListener('click', toggleFullscreen);
    
    document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement) {
            el.canvas.classList.remove('fullscreen-canvas');
            resizeCanvas();
        }
    });
    
    // Theme switcher click hooks
    el.themeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            changeTheme(btn.getAttribute('data-theme'));
        });
    });
    
    // Mode toggles
    el.visTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            el.visTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            state.currentVisualizerMode = tab.getAttribute('data-mode');
        });
    });
    
    // File upload mechanism
    el.uploadTriggerBtn.addEventListener('click', () => {
        el.audioUploader.click();
    });
    
    el.audioUploader.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files.length === 0) return;
        
        const file = files[0];
        const fileURL = URL.createObjectURL(file);
        
        // Extract pretty Title and Artist metadata from file name
        let title = file.name.replace(/\.[^/.]+$/, ""); // Remove extension
        let artist = "Local File Upload";
        
        // Check if filename contains a dash separating artist and title (e.g. "Daft Punk - One More Time")
        if (title.includes('-')) {
            const parts = title.split('-');
            artist = parts[0].trim();
            title = parts[1].trim();
        }
        
        // Add to state playlist
        const newTrack = {
            title: title,
            artist: artist,
            src: fileURL,
            cover: 'album_art.png' // Default artwork
        };
        
        state.playlist.push(newTrack);
        state.currentTrackIndex = state.playlist.length - 1;
        
        // Load & Auto-play
        initAudio();
        togglePlayState(true);
        loadTrack(state.currentTrackIndex);
    });

    // Custom filtering of tracks search bar (adds custom premium interactivity)
    el.songSearch.addEventListener('input', (e) => {
        const val = e.target.value.toLowerCase();
        const items = el.playlistSongs.querySelectorAll('.playlist-item');
        
        items.forEach(item => {
            const title = item.querySelector('.item-title').textContent.toLowerCase();
            const artist = item.querySelector('.item-artist').textContent.toLowerCase();
            
            if (title.includes(val) || artist.includes(val)) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    });

    // Handle canvas window scaling
    window.addEventListener('resize', resizeCanvas);
}

// Adjust canvas resolution dynamically
function resizeCanvas() {
    const rect = el.canvasContainer.getBoundingClientRect();
    
    // Scale Canvas pixels for sharp High DPI Retina displays
    const dpr = window.devicePixelRatio || 1;
    el.canvas.width = rect.width * dpr;
    el.canvas.height = rect.height * dpr;
    
    ctx.scale(dpr, dpr);
    
    // Normalize coordinates back inside the drawing scope
    el.canvas.style.width = `${rect.width}px`;
    el.canvas.style.height = `${rect.height}px`;
    
    // Re-initialize particles to spread nicely in resized dimensions
    if (state.particles.length > 0) {
        initParticles(state.particles.length);
    }
}

// --- App Initialization Entry Point ---
window.addEventListener('DOMContentLoaded', () => {
    // Initial scaling
    resizeCanvas();
    
    // Setup controls
    initEventListeners();
    
    // Set initial custom elements volume slider status
    updateVolumeSlider(state.prevVolume);
    el.audio.volume = state.prevVolume;
    
    // Populate queue list HTML details
    renderPlaylist();
    
    // Launch anim drawing loop immediately (renders beautiful fallback waves until played)
    startVisualizerLoop();
});

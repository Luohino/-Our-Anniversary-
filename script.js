let voiceEnabled = false;

let storyData = [];
let currentStep = -1; // Ready for first increment to 0
let isTyping = false;
let currentAudio = null;

window.addEventListener('load', async () => {
    // Interactive Gate to bypass browser audio restrictions
    const gate = document.createElement('div');
    gate.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: white; color: black; z-index: 10000;
        display: flex; align-items: center; justify-content: center;
        flex-direction: column; cursor: pointer;
        font-family: var(--font-serif); letter-spacing: 5px;
    `;
    gate.innerHTML = `
        <div style="font-size: 3.5rem; font-weight: bold; margin-bottom: 20px; font-family: 'Playfair Display', serif; filter: drop-shadow(0 0 10px rgba(0,0,0,0.1));">Tanaya</div>
        <div style="font-size: 0.9rem; opacity: 0.6; letter-spacing: 3px;">CLICK TO ENTER EXPERIENCE</div>
    `;
    document.body.appendChild(gate);

    gate.addEventListener('click', async () => {
        initAudio(); // Force unlock audio context
        gsap.to(gate, { opacity: 0, duration: 0.8, onComplete: () => gate.remove() });

        // Start the Cinematic Manga Intro
        initScene();
        initInkParticles();
        initInteractions();
        await loadStory();
        initCinematicHUD();
    }, { once: true });
});

function initInteractions() {
    const shine = document.querySelector('.cursor-shine');
    const layers = document.querySelectorAll('.scene-layer');

    window.addEventListener('mousemove', (e) => {
        // Hand-drawn ink blot cursor
        gsap.to(shine, {
            left: e.clientX,
            top: e.clientY,
            opacity: 0.8,
            duration: 0.1,
            background: 'radial-gradient(circle, rgba(0,0,0,0.4) 0%, transparent 60%)'
        });

        const x = (e.clientX - window.innerWidth / 2) / 40;
        const y = (e.clientY - window.innerHeight / 2) / 40;

        layers.forEach((layer, i) => {
            const speed = (i + 1) * 5;
            gsap.to(layer, { x: -x * speed, y: -y * speed, duration: 2, ease: 'power2.out' });
        });
    });
}

function initInkParticles() {
    const container = document.getElementById('gsap-particles');
    for (let i = 0; i < 60; i++) {
        const p = document.createElement('div');
        p.className = 'gsap-part';
        const isSpike = Math.random() > 0.7;

        if (isSpike) {
            // Speed Line / Spike
            p.style.width = Math.random() * 2 + 1 + 'px';
            p.style.height = Math.random() * 40 + 20 + 'px';
            p.style.background = 'black';
        } else {
            // Ink Blot
            const size = Math.random() * 5 + 2;
            p.style.width = size + 'px';
            p.style.height = size + 'px';
            p.style.background = `rgba(0, 0, 0, ${Math.random() * 0.5 + 0.3})`;
            p.style.borderRadius = '20% 80% 40% 60% / 50%';
        }

        container.appendChild(p);
        animateInk(p);
    }
}

function animateInk(p) {
    gsap.set(p, {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        opacity: 0,
        rotation: Math.random() * 360
    });

    const tl = gsap.timeline({ repeat: -1 });
    tl.to(p, {
        opacity: 1,
        duration: 2,
    })
        .to(p, {
            y: `-=${Math.random() * 500 + 200}`,
            x: `+=${Math.random() * 200 - 100}`,
            rotation: `+=${Math.random() * 180}`,
            duration: Math.random() * 5 + 5,
            ease: 'none'
        }, 0)
        .to(p, {
            opacity: 0,
            duration: 2
        }, "-=2");
}

function initScene() {
    const titleEl = document.querySelector('.main-title');
    const text = titleEl.textContent;
    titleEl.innerHTML = '';
    titleEl.style.opacity = 1;

    // Split text into stamps
    text.split('').forEach(char => {
        const span = document.createElement('span');
        span.textContent = char === ' ' ? '\u00A0' : char;
        span.className = 'char-stamp';
        titleEl.appendChild(span);
    });

    const farBg = document.getElementById('bg-far');
    farBg.style.backgroundImage = `url('./public/manga_welcoming_hero_shot_1773056272604.png')`;
    farBg.style.filter = 'contrast(1.4) grayscale(1)';

    const tl = gsap.timeline();

    // The Reveal Sequence
    tl.to(farBg, { opacity: 1, duration: 1 })
        .to('.char-stamp', {
            opacity: 1,
            scale: 1,
            filter: 'blur(0px)',
            duration: 0.3,
            stagger: {
                each: 0.15,
                onStart: function () { playImpactSound(); }
            },
            ease: 'power4.in'
        })
        .to('.flash-overlay', {
            opacity: 1,
            duration: 0.05,
            yoyo: true,
            repeat: 1,
            ease: 'none',
            onStart: () => playFlashSound()
        }, "-=0.1")
        .to('.roman-numeral', {
            opacity: 1,
            duration: 0.5
        })
        .to('.roman-numeral', {
            '--line-scale': 1,
            duration: 0.8,
            ease: 'expo.out'
        }, "-=0.2")
        .to('.btn-manga', {
            opacity: 1,
            y: 0,
            duration: 1,
            ease: 'back.out(1.7)'
        }, "-=0.5");

    // Manga Dynamic Zoom
    gsap.to(farBg, { scale: 1.1, duration: 15, repeat: -1, yoyo: true, ease: 'sine.inOut' });
}

// Programmatic Manga Audio Engine
let audioCtx;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => {
            // Confirmation ping
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(440, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.1);
        });
    }
}

// Global unlock on first interaction
window.addEventListener('click', initAudio, { once: true });
window.addEventListener('touchstart', initAudio, { once: true });
window.addEventListener('keydown', initAudio, { once: true });

function playImpactSound() {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;

    // Layer 1: The "Hammer Head" (Sharp percussive thwack)
    const head = audioCtx.createOscillator();
    const headGain = audioCtx.createGain();
    head.type = 'sine';
    head.frequency.setValueAtTime(400, now);
    head.frequency.exponentialRampToValueAtTime(50, now + 0.08);
    headGain.gain.setValueAtTime(0.7, now);
    headGain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
    head.connect(headGain);
    headGain.connect(audioCtx.destination);

    // Layer 2: The "Crack" (High-pass filtered noise for impact snap)
    const bufferSize = audioCtx.sampleRate * 0.03;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(3000, now);
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.3, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.03);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);

    // Layer 3: The "Weight" (Deep sub-triangle thud - Lengthened)
    const sub = audioCtx.createOscillator();
    const subGain = audioCtx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(60, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 0.4);
    subGain.gain.setValueAtTime(0.7, now);
    subGain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    sub.connect(subGain);
    subGain.connect(audioCtx.destination);

    head.start(now);
    noise.start(now);
    sub.start(now);

    head.stop(now + 0.08);
    sub.stop(now + 0.4);
}

function playFlashSound() {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;

    // Thunderous Roar Layer
    const sub = audioCtx.createOscillator();
    const gSub = audioCtx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 0.6);
    gSub.gain.setValueAtTime(0.5, now);
    gSub.gain.exponentialRampToValueAtTime(0.01, now + 1.0);

    const noiseSize = audioCtx.sampleRate * 1.0;
    const nBuffer = audioCtx.createBuffer(1, noiseSize, audioCtx.sampleRate);
    const nData = nBuffer.getChannelData(0);
    for (let i = 0; i < noiseSize; i++) nData[i] = Math.random() * 2 - 1;

    const noise = audioCtx.createBufferSource();
    noise.buffer = nBuffer;
    const nFilter = audioCtx.createBiquadFilter();
    nFilter.type = 'lowpass';
    nFilter.frequency.setValueAtTime(300, now);
    nFilter.frequency.exponentialRampToValueAtTime(900, now + 0.5);
    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.3, now);
    nGain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    sub.connect(gSub);
    nGain.connect(audioCtx.destination);
    gSub.connect(audioCtx.destination);

    noise.start(now);
    sub.start(now);
    sub.stop(now + 1.0);
}

const startBtn = document.getElementById('start-journey');
startBtn.addEventListener('click', () => {
    // V46: Hide Mouse Cursor for Movie Mode
    document.body.style.cursor = 'none';
    const shine = document.querySelector('.cursor-shine');
    if (shine) shine.style.display = 'none';

    // V44: Trigger Romantic Soundtrack
    const bgMusic = document.getElementById('bg-music');
    if (bgMusic) {
        bgMusic.volume = 0.4;
        bgMusic.play().catch(e => console.error("Soundtrack failed:", e));
    }

    const tl = gsap.timeline();
    // Manga Explosion Transition
    tl.to('.hud-layer', { duration: 0.5, opacity: 0, scale: 0.8, ease: 'power2.in' })
        .to('.perspective-container', { duration: 1, scale: 5, opacity: 0, ease: 'power2.in' }, 0)
        .to('.white-out', { duration: 0.5, opacity: 1, background: 'black', ease: 'none' }, 0.5)
        .add(() => {
            document.getElementById('entry-scene').style.display = 'none';
            document.getElementById('entry-scene').classList.remove('active');
            document.getElementById('story-scene').classList.add('active');
            showNextChapter(); // This will increment currentStep to 0
        })
        .to('.white-out', { duration: 1, opacity: 0 });
});

function initCinematicHUD() {
    // V45: Movie Mode - All manual click-to-advance listeners removed.
}

async function showNextChapter() {
    if (currentStep >= storyData.length - 1) {
        finishJourney();
        return;
    }

    currentStep++;
    const data = storyData[currentStep];

    // Background handling
    if (data.bg) {
        updateBackground(data.bg);
    }

    // Type out text
    typeText(data.text);

    // Pre-fetch next background
    if (currentStep < storyData.length - 1) {
        const nextData = storyData[currentStep + 1];
        if (nextData.bg) {
            const img = new Image();
            img.src = `./public/img/${nextData.bg}`;
        }
    }
}

function speak(text) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.volume = 0.8;
    utterance.pitch = 1.2;
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
}

let activeLayer = 1; // Toggles between 1 and 2

function updateBackground(imgUrl) {
    const layer1 = document.getElementById('bg-far');
    const layer2 = document.getElementById('bg-mid');
    const path = `./public/${imgUrl}`;

    // Prevent redundant updates
    if (layer1.dataset.current === imgUrl || layer2.dataset.current === imgUrl) return;

    const incoming = activeLayer === 1 ? layer2 : layer1;
    const outgoing = activeLayer === 1 ? layer1 : layer2;

    incoming.dataset.current = imgUrl;

    // 1. Prepare Incoming Layer
    incoming.style.backgroundImage = `url('${path}')`;
    incoming.style.zIndex = activeLayer === 1 ? -70 : -75; // Alternate stack

    // 2. Kill only motion on the layers we are touching
    gsap.killTweensOf([incoming, outgoing]);

    // 3. Cinematic Cross-Fade
    // Fade in incoming, fade out outgoing
    gsap.to(incoming, {
        opacity: 1,
        duration: 2.5,
        ease: "power1.inOut"
    });

    gsap.to(outgoing, {
        opacity: 0,
        duration: 2.5,
        ease: "power1.inOut"
    });

    // 4. THE LIVING CANVAS: Subtle 'Breathing' Zoom
    // We start slightly zoomed and move slowly to 1.08 (crisper focus)
    gsap.fromTo(incoming,
        { scale: 1.02, filter: 'contrast(1.2) grayscale(1)' },
        {
            scale: 1.08,
            duration: 20, // Slower, more atmospheric
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            overwrite: "auto"
        }
    );

    // 5. Toggle layer for next time
    activeLayer = activeLayer === 1 ? 2 : 1;
}

async function loadStory() {
    storyData = [
        { "bg": "s1.png", "speaker": "Ani", "emotion": "joy", "text": "Hey..." },
        { "bg": "s2.png", "speaker": "Ani", "emotion": "joy", "text": "It's our anniversary!" },
        { "bg": "s3.png", "speaker": "Ani", "emotion": "joy", "text": "Happy anniversary to you! Yay!" },
        { "bg": "s4.png", "speaker": "Ani", "emotion": "whisper", "text": "Blah... blah..." },
        { "bg": "s5.png", "speaker": "Ani", "emotion": "whisper", "text": "That's what I was going to do." },
        { "bg": "s6.png", "speaker": "Ani", "emotion": "suspense", "text": "And then... I stopped." },

        { "bg": "s7.png", "speaker": "Ani", "emotion": "whisper", "text": "I realized..." },
        { "bg": "s8.png", "speaker": "Ani", "emotion": "whisper", "text": "I wanted to do something special." },
        { "bg": "s9.png", "speaker": "Ani", "emotion": "suspense", "text": "Because..." },
        { "bg": "s10.png", "speaker": "Ani", "emotion": "suspense", "text": "You..." },
        { "bg": "s11.png", "speaker": "Ani", "emotion": "suspense", "text": "Are..." },
        { "bg": "s12.png", "speaker": "Ani", "emotion": "suspense", "text": "Special." },

        { "bg": "s13.png", "speaker": "Ani", "emotion": "joy", "text": "Today is just special... so special to you." },
        { "bg": "s14.png", "speaker": "Ani", "emotion": "suspense", "text": "That's why... let's make it..." },
        { "bg": "s15.png", "speaker": "Ani", "emotion": "joy", "text": "The best celebration ever!" },

        { "bg": "s16.png", "speaker": "Ani", "emotion": "joy", "text": "And let me share a piece of happiness with you." },
        { "bg": "s17.png", "speaker": "Ani", "emotion": "joy", "text": "I made all this as a present for you." },
        { "bg": "s18.png", "speaker": "Ani", "emotion": "sadness", "text": "Thanks for being there... for the relationship we made." },
        { "bg": "s19.png", "speaker": "Ani", "emotion": "sadness", "text": "Thanks for everything." },

        { "bg": "s20.png", "speaker": "Ani", "emotion": "suspense", "text": "But, hold on..." },
        { "bg": "s21.png", "speaker": "Ani", "emotion": "whisper", "text": "I have so many things to share." },
        { "bg": "s22.png", "speaker": "Ani", "emotion": "whisper", "text": "I'm not exactly a yapper..." },
        { "bg": "s23.png", "speaker": "Ani", "emotion": "joy", "text": "But for you? I can be. Haha." },

        { "bg": "s24.png", "speaker": "Ani", "emotion": "sadness", "text": "The truth is..." },
        { "bg": "s25.png", "speaker": "Ani", "emotion": "sadness", "text": "I appreciate you being with me." },
        { "bg": "s26.png", "speaker": "Ani", "emotion": "sadness", "text": "But I've never apologized for all I've done..." },
        { "bg": "s27.png", "speaker": "Ani", "emotion": "sadness", "text": "Maybe I've hurt you without realizing it." },
        { "bg": "s28.png", "speaker": "Ani", "emotion": "sadness", "text": "Maybe my words weren't enough to satisfy you." },

        { "bg": "s29.png", "speaker": "Ani", "emotion": "sadness", "text": "I'm sorry for whatever I did to hurt you." },
        { "bg": "s30.png", "speaker": "Ani", "emotion": "sadness", "text": "I'm sorry for everything that brought you shame." },
        { "bg": "s31.png", "speaker": "Ani", "emotion": "joy", "text": "I will try my best... better than anything. Miss Pervert." },

        { "bg": "s32.png", "speaker": "Ani", "emotion": "suspense", "text": "I have the chance to say anything now..." },
        { "bg": "s33.png", "speaker": "Ani", "emotion": "sadness", "text": "But I'm lost for words." },
        { "bg": "s34.png", "speaker": "Ani", "emotion": "joy", "text": "You are the person I admire the most." },
        { "bg": "s35.png", "speaker": "Ani", "emotion": "joy", "text": "The one I want to marry. My everything." },
        { "bg": "s36.png", "speaker": "Ani", "emotion": "sadness", "text": "I don't know how to talk to others... I'm shy." },
        { "bg": "s37.png", "speaker": "Ani", "emotion": "sadness", "text": "I hesitate. And even with you, I can't explain it properly." },

        { "bg": "s38.png", "speaker": "Ani", "emotion": "whisper", "text": "Because my feelings are beyond any imagination." },
        { "bg": "s39.png", "speaker": "Ani", "emotion": "whisper", "text": "But I hope this reaches you, my love." },
        { "bg": "s40.png", "speaker": "Ani", "emotion": "whisper", "text": "These texts show what I'm thinking..." },
        { "bg": "s41.png", "speaker": "Ani", "emotion": "whisper", "text": "But they can't describe what I'm feeling." },

        { "bg": "s42.png", "speaker": "Ani", "emotion": "joy", "text": "I think I yapped... oops. SORRY." },
        { "bg": "s43.png", "speaker": "Ani", "emotion": "joy", "text": "Happy Anniversary, my love." },
        { "bg": "s44.png", "speaker": "Ani", "emotion": "joy", "text": "Don't leave me yet, you pervert." },
        { "bg": "s45.png", "speaker": "Ani", "emotion": "joy", "text": "We have many years ahead... to marry, have kids, and be together." },

        { "bg": "s46.png", "speaker": "Ani", "emotion": "joy", "text": "We might struggle in life... but that doesn't mean we'll leave." },
        { "bg": "s47.png", "speaker": "Ani", "emotion": "suspense", "text": "Hell no! There is no way I'm leaving you. Hehe." },
        { "bg": "s48.png", "speaker": "Ani", "emotion": "joy", "text": "I hope you read it all. Happy Anniversary..." },
        { "bg": "s49.png", "speaker": "Ani", "emotion": "joy", "text": "My dear love... my pride: Tanaya." }
    ];
}

function typeText(text) {
    const textEl = document.getElementById('vn-text');
    textEl.textContent = "";
    isTyping = true;
    let i = 0;
    const interval = setInterval(() => {
        if (i < text.length) {
            textEl.textContent += text.charAt(i);
            i++;
        } else {
            clearInterval(interval);
            isTyping = false;

            // V42: Auto-advance after typing finishes (1 second delay)
            setTimeout(() => {
                if (!isTyping && currentStep < storyData.length - 1) {
                    showNextChapter();
                }
            }, 1000);
        }
    }, 50);
    window.currentTypingInterval = interval;
    window.fullText = text;
}

function finishJourney() {
    window.speechSynthesis.cancel();
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    gsap.to('#cinematic-hud', { opacity: 0, scale: 0.5, duration: 1, ease: 'back.in(2)' });
    const finalMsg = document.createElement('div');
    finalMsg.className = 'final-overlay';
    finalMsg.innerHTML = '<h1 style="font-family:Cinzel; font-size:8rem; color:black; text-shadow:10px 10px 0px #eee; filter: drop-shadow(0 0 50px white);">THE END?</h1><p style="font-family:Quicksand; font-size:1.5rem; color:black; margin-top:20px;">VOLUME 2 COMPLETE</p>';
    finalMsg.style.cssText = 'position:fixed; top:50%; left:50%; transform:translate(-50%, -50%); opacity:0; z-index:1000; text-align:center; width:100%;';
    document.body.appendChild(finalMsg);
    gsap.to(finalMsg, { opacity: 1, duration: 2, delay: 1, ease: 'elastic.out(1, 0.3)' });
}

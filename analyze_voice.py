import librosa
import numpy as np
import sys
import os
import sounddevice as sd
import soundfile as sf
from scipy.io import wavfile

# V33: Robust Voice Profiler
def record_audio(duration=8, fs=44100):
    test_sentence = """
    "The quick brown fox jumps over the lazy dog. 
    I am so happy to share this beautiful 
    anniversary moment with you today."
    """
    
    print(f"\n" + "="*40)
    print(f"       VOICE CAPTURE MODE")
    print("="*40)
    print(f"\nPlease read this aloud at ZERO:")
    print(f"\033[1;32m{test_sentence}\033[0m")
    
    for i in range(5, 0, -1):
        print(f"Starting in {i}...", end='\r')
        sd.sleep(1000)
    
    print("\n🔴 RECORDING NOW... (READ THE SCRIPT!)")
    recording = sd.rec(int(duration * fs), samplerate=fs, channels=1)
    sd.wait()
    print("✅ RECORDING FINISHED.")
    
    file_path = "live_recording.wav"
    wavfile.write(file_path, fs, (recording * 32767).astype(np.int16))
    return file_path

def analyze_voice(file_path, user_gender, user_age):
    print(f"\nAnalyzing Vocal Texture...")
    
    try:
        y, sr = librosa.load(file_path)
    except Exception as e:
        print(f"Error: {e}")
        return

    # 1. Improved Pitch Detection (PYIN)
    f0, voiced_flag, voiced_probs = librosa.pyin(y, fmin=librosa.note_to_hz('C2'), fmax=librosa.note_to_hz('C7'))
    pitch_mean = np.nanmean(f0) if np.any(~np.isnan(f0)) else 0
    
    # 2. Spectral Centroid (Timbre/Depth)
    centroid = np.mean(librosa.feature.spectral_centroid(y=y, sr=sr))
    if centroid < 1300: timbre = "very deep, resonant, and gravelly"
    elif centroid < 2200: timbre = "warm, deep, and smooth"
    else: timbre = "bright, clear, and energetic"
    
    # 3. Texture (Zero Crossing Rate)
    zcr = np.mean(librosa.feature.zero_crossing_rate(y))
    if zcr < 0.04: texture = "silky smooth and clean"
    elif zcr < 0.08: texture = "slightly textured and natural"
    else: texture = "raspy, breathy, and intimate"

    # 4. Rhythm/Speed
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    pace = "calm and deliberate" if tempo < 95 else "vibrant and energetic"

    # 5. Soul/Emotion Descriptor (Based on user feedback of "depressed")
    # We add positive emotional keywords to the "timbre" and "delivery"
    emotion_keywords = "warm, joyful, and charismatic" if tempo > 80 else "gentle, romantic, and deeply caring"

    # Prompt Construction
    prompt = f"A {user_age} {user_gender} with a {timbre} voice that has a {emotion_keywords} soul. "
    prompt += f"The vocal texture is {texture}, speaking at a {pace} tempo. "
    prompt += f"The delivery is lively, spirited, and full of anniversary celebration energy."

    print("\n" + "*"*40)
    print("✨ YOUR CUSTOM ELEVENLABS PROMPT ✨")
    print("*"*40)
    print(f"\n\033[1;36m{prompt}\033[0m")
    print("\n" + "*"*40)
    print("\nPaste this here: https://elevenlabs.io/app/voice-design")

if __name__ == "__main__":
    print("\n[ QUICK SETUP ]")
    gender = input("Enter your gender (man/woman/neutral): ").strip().lower()
    age = input("Enter your age group (young/middle-aged/mature): ").strip().lower()
    
    print("\nNo file provided. Entering recording mode...")
    recording_file = record_audio(duration=8)
    analyze_voice(recording_file, gender, age)

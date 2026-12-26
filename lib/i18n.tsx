'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const en = {
  visitors: 'visitors', soundOn: 'Sound on', soundOff: 'Sound off',
  head1: 'Write it down.', head2: 'Press record.',
  script: 'Script', voice: 'Voice', story: 'Story', demo: 'Product demo',
  placeholder: 'Type or paste text here',
  stability: 'Stability', style: 'Style', speed: 'Speed',
  record: 'Record speech', recording: 'Recording…', ready: 'Your take is ready', blank: 'Blank tape',
  characters: 'characters', play: 'Play', pause: 'Pause', save: 'Save', share: 'Share', copied: 'Link copied',
  hear: 'Hear sample', enterText: 'Please enter some text', failed: 'Could not generate speech. Please try again.',
  paused: 'Speech is paused for now.', gone: 'That shared recording has expired.',
  limitTitle: 'Today’s limit is over', limitText: 'Come back tomorrow! Next chance in:', okay: 'Okay',
  topic: 'Topic, for example: a monsoon evening', write: 'Write with AI', writing: 'Writing…', writeFailed: 'Could not write a script. Please try again.',
  voicesBy: 'Voices by', kept: 'Recordings are saved for 7 days.',
  twoVoices: 'Two voices', second: 'Second voice (B)', twoHint: 'Start lines with A: or B:, up to 6 turns.', tooMany: 'Use at most 6 turns in a conversation.',
  moods: 'Mood', calm: 'Story', news: 'News', ad: 'Ad', video: 'Video', filming: 'Making video…', videoFailed: 'This browser cannot make the video.',
  daily: 'Line of the day', use: 'Use it',
  dialogueSample: 'A: Did you hear the new machine can talk?\nB: Talk? It will not stop talking!\nA: Then press record before it starts again.',
  samples: [
    'The lighthouse had been dark for forty years. Tonight, at exactly nine, its lamp turned on by itself.',
    'Meet your new assistant. Type anything, pick a voice, and hear it in seconds.',
  ],
};

type Text = typeof en;

const hi: Text = {
  visitors: 'विज़िटर', soundOn: 'आवाज़ चालू', soundOff: 'आवाज़ बंद',
  head1: 'लिख डालिए।', head2: 'रिकॉर्ड दबाइए।',
  script: 'स्क्रिप्ट', voice: 'आवाज़', story: 'कहानी', demo: 'प्रोडक्ट डेमो',
  placeholder: 'यहाँ लिखें या पेस्ट करें',
  stability: 'स्थिरता', style: 'अंदाज़', speed: 'रफ़्तार',
  record: 'रिकॉर्ड करें', recording: 'रिकॉर्ड हो रहा है…', ready: 'आपकी रिकॉर्डिंग तैयार है', blank: 'खाली टेप',
  characters: 'अक्षर', play: 'चलाएँ', pause: 'रोकें', save: 'सेव', share: 'शेयर', copied: 'लिंक कॉपी हो गया',
  hear: 'नमूना सुनें', enterText: 'पहले कुछ लिखिए', failed: 'आवाज़ नहीं बन पाई। दोबारा कोशिश करें।',
  paused: 'अभी आवाज़ बनाना बंद है।', gone: 'यह शेयर की गई रिकॉर्डिंग अब नहीं रही।',
  limitTitle: 'आज की सीमा खत्म हो गई', limitText: 'कल आइए! अगला मौका इतनी देर में:', okay: 'ठीक है',
  topic: 'विषय, जैसे: बारिश की एक शाम', write: 'AI से लिखवाएँ', writing: 'लिख रहा है…', writeFailed: 'स्क्रिप्ट नहीं बन पाई। दोबारा कोशिश करें।',
  voicesBy: 'आवाज़ें:', kept: 'रिकॉर्डिंग 7 दिन तक सेव रहती है।',
  twoVoices: 'दो आवाज़ें', second: 'दूसरी आवाज़ (B)', twoHint: 'हर लाइन A: या B: से शुरू करें, ज़्यादा से ज़्यादा 6 बारी।', tooMany: 'बातचीत में ज़्यादा से ज़्यादा 6 बारी रखें।',
  moods: 'मूड', calm: 'कहानी', news: 'समाचार', ad: 'विज्ञापन', video: 'वीडियो', filming: 'वीडियो बन रहा है…', videoFailed: 'इस ब्राउज़र में वीडियो नहीं बन सकता।',
  daily: 'आज की लाइन', use: 'इस्तेमाल करें',
  dialogueSample: 'A: सुना है ये मशीन बोलती भी है?\nB: बोलती है? चुप ही नहीं होती!\nA: तो इससे पहले कि फिर शुरू हो, रिकॉर्ड दबा दो।',
  samples: [
    'लाइटहाउस चालीस साल से अँधेरे में था। आज रात, ठीक नौ बजे, उसकी बत्ती अपने आप जल उठी।',
    'मिलिए अपने नए साथी से। कुछ भी लिखिए, आवाज़ चुनिए, और पल भर में सुनिए।',
  ],
};

const hinglish: Text = {
  visitors: 'visitors', soundOn: 'Sound on', soundOff: 'Sound off',
  head1: 'Likh daalo.', head2: 'Record dabao.',
  script: 'Script', voice: 'Awaaz', story: 'Kahani', demo: 'Product demo',
  placeholder: 'Yahan likho ya paste karo',
  stability: 'Stability', style: 'Andaaz', speed: 'Speed',
  record: 'Record karo', recording: 'Record ho raha hai…', ready: 'Aapki recording ready hai', blank: 'Khaali tape',
  characters: 'characters', play: 'Chalao', pause: 'Roko', save: 'Save', share: 'Share', copied: 'Link copy ho gaya',
  hear: 'Sample suno', enterText: 'Pehle kuch likho', failed: 'Awaaz nahi ban paayi. Dobara try karo.',
  paused: 'Abhi awaaz banana band hai.', gone: 'Ye shared recording ab nahi rahi.',
  limitTitle: 'Aaj ki limit khatam ho gayi', limitText: 'Kal aana! Agla chance itni der mein:', okay: 'Theek hai',
  topic: 'Topic, jaise: baarish wali shaam', write: 'AI se likhwao', writing: 'Likh raha hai…', writeFailed: 'Script nahi ban paayi. Dobara try karo.',
  voicesBy: 'Awaazein:', kept: 'Recordings 7 din tak save rehti hain.',
  twoVoices: 'Do awaazein', second: 'Doosri awaaz (B)', twoHint: 'Har line A: ya B: se shuru karo, 6 turns tak.', tooMany: 'Baatcheet mein zyada se zyada 6 turns rakho.',
  moods: 'Mood', calm: 'Kahani', news: 'News', ad: 'Ad', video: 'Video', filming: 'Video ban raha hai…', videoFailed: 'Is browser mein video nahi ban sakta.',
  daily: 'Aaj ki line', use: 'Lagao',
  dialogueSample: 'A: Suna hai ye machine bolti bhi hai?\nB: Bolti hai? Chup hi nahi hoti!\nA: Toh phir shuru hone se pehle record dabao.',
  samples: [
    'Lighthouse chalis saal se andhere mein tha. Aaj raat, theek nau baje, uski light apne aap jal gayi.',
    'Milo apne naye assistant se. Kuch bhi likho, voice chuno, aur turant suno.',
  ],
};

const DICTS = { en, hi, hinglish };
export type Lang = keyof typeof DICTS;
export const LANGS: [Lang, string][] = [['en', 'EN'], ['hi', 'हिं'], ['hinglish', 'Hinglish']];

const Context = createContext<{ lang: Lang; t: Text; setLang: (lang: Lang) => void }>({ lang: 'en', t: en, setLang: () => {} });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, set] = useState<Lang>('en');

  useEffect(() => {
    const stored = localStorage.getItem('lang');
    if (stored && stored in DICTS) set(stored as Lang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'hinglish' ? 'hi-Latn' : lang;
  }, [lang]);

  const setLang = (next: Lang) => {
    localStorage.setItem('lang', next);
    set(next);
  };

  return <Context.Provider value={{ lang, t: DICTS[lang], setLang }}>{children}</Context.Provider>;
}

export const useLang = () => useContext(Context);

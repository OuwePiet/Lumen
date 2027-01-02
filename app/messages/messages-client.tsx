"use client"

import Link from "next/link"
import { useUI } from "../via-ui"
import ViaGroupChat from "./via-group-chat"
import { readRichMessageRouting, replyLabels } from "./via-rich-metadata"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, Search, SquarePen } from "lucide-react"
import { viaModernIdentity } from "../deso-identity-modern"
import ParticipationGate from "../participation-gate"
import { getDMThreads, getPaginatedDMThread, getProfiles } from "deso-protocol"
import { sendViaDMTransaction, getViaDefaultDMGroups } from "./deso-dm-transaction"
import { readViaLocalSettings, VIA_SETTINGS_EVENT, type ViaLanguage } from "../via-local-settings"

type AccessGroupInfo = {
  OwnerPublicKeyBase58Check?: string
  AccessGroupPublicKeyBase58Check?: string
  AccessGroupKeyName?: string
}

type MessageInfo = {
  EncryptedText?: string
  TimestampNanos?: number
  TimestampNanosString?: string
  ExtraData?: Record<string, string>
}

type ThreadEntry = {
  ChatType?: string
  SenderInfo?: AccessGroupInfo
  RecipientInfo?: AccessGroupInfo
  MessageInfo?: MessageInfo
  SenderAccessGroupOwnerPublicKeyBase58Check?: string
  RecipientAccessGroupOwnerPublicKeyBase58Check?: string
  SenderPublicKeyBase58Check?: string
  RecipientPublicKeyBase58Check?: string
  TimestampNanos?: number
  EncryptedText?: string
}

type Profile = {
  Username?: string
  PublicKeyBase58Check?: string
  ProfilePic?: string
}

type DMThreadResponse = {
  ThreadMessages?: ThreadEntry[]
  PublicKeyToProfileEntryResponse?: Record<string, Profile>
}

type ThreadsResponse = {
  OrderedContactsWithMessages?: ThreadEntry[]
  MessageThreads?: ThreadEntry[]
  NewMessageEntries?: ThreadEntry[]
  PublicKeyToProfileEntryResponse?: Record<string, Profile>
  PublicKeyToProfileEntry?: Record<string, Profile>
}

type Copy = {
  kicker: string
  title: string
  intro: string
  back: string
  search: string
  noAccount: string
  noAccountText: string
  loading: string
  unavailable: string
  empty: string
  encrypted: string
  identityNote: string
  newMessage: string
  selectConversation: string
  loadMore: string
  typeMessage: string
  send: string
  recipient: string
  cancel: string
}

const COPY: Record<ViaLanguage | "Hindi", Copy> = {
  Dutch: {
    kicker: "VIA · BERICHTEN",
    title: "Berichten",
    intro: "Privégesprekken via DeSo. Gesprekken worden rechtstreeks van het DeSo-netwerk geladen.",
    back: "Terug naar VIA",
    search: "Zoek gesprekken",
    noAccount: "Geen DeSo-account verbonden",
    noAccountText: "Log in met DeSo Identity om je privégesprekken te laden.",
    loading: "Gesprekken laden…",
    unavailable: "Berichten zijn tijdelijk niet beschikbaar.",
    empty: "Nog geen gesprekken gevonden.",
    encrypted: "Versleuteld DeSo-bericht",
    identityNote: "Lezen en verzenden gebruikt DeSo Identity voor encryptie en decryptie. VIA slaat privéberichten niet zelf op.",
    newMessage: "Nieuw bericht",
    selectConversation: "Selecteer een gesprek",
    loadMore: "Laad meer", typeMessage: "Typ een bericht…", send: "Verstuur", recipient: "DeSo gebruikersnaam of public key", cancel: "Annuleer",
  },
  English: {
    kicker: "VIA · MESSAGES",
    title: "Messages",
    intro: "Private conversations via DeSo. Threads are loaded directly from the DeSo network.",
    back: "Back to VIA",
    search: "Search conversations",
    noAccount: "No DeSo account connected",
    noAccountText: "Log in with DeSo Identity to load your private conversations.",
    loading: "Loading conversations…",
    unavailable: "Messages are temporarily unavailable.",
    empty: "No conversations found yet.",
    encrypted: "Encrypted DeSo message",
    identityNote: "Reading and sending uses DeSo Identity for encryption and decryption. VIA does not store private messages itself.",
    newMessage: "New message",
    selectConversation: "Select a conversation",
    loadMore: "Load more", typeMessage: "Type a message…", send: "Send", recipient: "DeSo username or public key", cancel: "Cancel",
  },
  French: {
    kicker: "VIA · MESSAGES",
    title: "Messages",
    intro: "Conversations privées via DeSo. Les discussions sont chargées directement depuis le réseau DeSo.",
    back: "Retour à VIA",
    search: "Rechercher des conversations",
    noAccount: "Aucun compte DeSo connecté",
    noAccountText: "Connectez-vous avec DeSo Identity pour charger vos conversations privées.",
    loading: "Chargement des conversations…",
    unavailable: "Les messages sont temporairement indisponibles.",
    empty: "Aucune conversation trouvée.",
    encrypted: "Message DeSo chiffré",
    identityNote: "La lecture et l’envoi utilisent DeSo Identity pour le chiffrement et le déchiffrement. VIA ne stocke pas lui-même les messages privés.",
    newMessage: "Nouveau message",
    selectConversation: "Sélectionnez une conversation",
    loadMore: "Charger plus", typeMessage: "Écrivez un message…", send: "Envoyer", recipient: "Nom DeSo ou clé publique", cancel: "Annuler",
  },
  Spanish: {
    kicker: "VIA · MENSAJES",
    title: "Mensajes",
    intro: "Conversaciones privadas mediante DeSo. Los hilos se cargan directamente desde la red DeSo.",
    back: "Volver a VIA",
    search: "Buscar conversaciones",
    noAccount: "No hay una cuenta DeSo conectada",
    noAccountText: "Inicia sesión con DeSo Identity para cargar tus conversaciones privadas.",
    loading: "Cargando conversaciones…",
    unavailable: "Los mensajes no están disponibles temporalmente.",
    empty: "Aún no se encontraron conversaciones.",
    encrypted: "Mensaje DeSo cifrado",
    identityNote: "La lectura y el envío usan DeSo Identity para cifrar y descifrar. VIA no almacena los mensajes privados.",
    newMessage: "Nuevo mensaje",
    selectConversation: "Selecciona una conversación",
    loadMore: "Cargar más", typeMessage: "Escribe un mensaje…", send: "Enviar", recipient: "Usuario DeSo o clave pública", cancel: "Cancelar",
  },
  Chinese: {
    kicker: "VIA · 消息",
    title: "消息",
    intro: "通过 DeSo 进行私人对话。会话直接从 DeSo 网络加载。",
    back: "返回 VIA",
    search: "搜索会话",
    noAccount: "未连接 DeSo 账户",
    noAccountText: "使用 DeSo Identity 登录以加载私人会话。",
    loading: "正在加载会话…",
    unavailable: "消息暂时不可用。",
    empty: "尚未找到会话。",
    encrypted: "已加密的 DeSo 消息",
    identityNote: "读取和发送通过 DeSo Identity 完成加密和解密。VIA 不自行存储私人消息。",
    newMessage: "新消息",
    selectConversation: "选择一个会话",
    loadMore: "加载更多", typeMessage: "输入消息…", send: "发送", recipient: "DeSo 用户名或公钥", cancel: "取消",
  },
  Hindi: {
    kicker: "VIA · संदेश", title: "संदेश", intro: "DeSo के माध्यम से निजी बातचीत। वार्तालाप सीधे DeSo नेटवर्क से लोड होते हैं।",
    back: "VIA पर वापस जाएँ", search: "बातचीत खोजें", noAccount: "कोई DeSo खाता कनेक्ट नहीं है",
    noAccountText: "अपनी निजी बातचीत लोड करने के लिए DeSo Identity से लॉग इन करें।", loading: "बातचीत लोड हो रही है…",
    unavailable: "संदेश अस्थायी रूप से उपलब्ध नहीं हैं।", empty: "अभी कोई बातचीत नहीं मिली।", encrypted: "एन्क्रिप्टेड DeSo संदेश",
    identityNote: "पढ़ने और भेजने में encryption और decryption के लिए DeSo Identity का उपयोग होता है। VIA निजी संदेश स्वयं संग्रहीत नहीं करता।",
    newMessage: "नया संदेश", selectConversation: "बातचीत चुनें", loadMore: "और लोड करें", typeMessage: "संदेश लिखें…", send: "भेजें", recipient: "DeSo उपयोगकर्ता नाम या public key", cancel: "रद्द करें",
  },
}

const EXTRA_COPY: Record<string, Copy> = {
  "ta": {
    "kicker": "VIA · செய்திகள்",
    "title": "செய்திகள்",
    "intro": "DeSo வழியாக தனிப்பட்ட உரையாடல்கள். உரையாடல்கள் நேரடியாக DeSo நெட்வொர்க்கிலிருந்து ஏற்றப்படுகின்றன.",
    "back": "VIA க்கு திரும்பு",
    "search": "உரையாடல்களைத் தேடு",
    "noAccount": "DeSo கணக்கு இணைக்கப்படவில்லை",
    "noAccountText": "தனிப்பட்ட உரையாடல்களை ஏற்ற DeSo Identity மூலம் உள்நுழையவும்.",
    "loading": "உரையாடல்கள் ஏற்றப்படுகின்றன…",
    "unavailable": "செய்திகள் தற்காலிகமாக கிடைக்கவில்லை.",
    "empty": "உரையாடல்கள் இல்லை.",
    "encrypted": "மறையாக்கப்பட்ட DeSo செய்தி",
    "identityNote": "படிக்கவும் அனுப்பவும் DeSo Identity மறையாக்கத்தைப் பயன்படுத்துகிறது. VIA தனிப்பட்ட செய்திகளை சேமிப்பதில்லை.",
    "newMessage": "புதிய செய்தி",
    "selectConversation": "உரையாடலைத் தேர்ந்தெடு",
    "loadMore": "மேலும் ஏற்று",
    "typeMessage": "செய்தியைத் தட்டச்சு செய்…",
    "send": "அனுப்பு",
    "recipient": "DeSo பயனர்பெயர் அல்லது பொதுச் சாவி",
    "cancel": "ரத்து செய்"
  },
  "te": {
    "kicker": "VIA · సందేశాలు",
    "title": "సందేశాలు",
    "intro": "DeSo ద్వారా వ్యక్తిగత సంభాషణలు. సంభాషణలు నేరుగా DeSo నెట్‌వర్క్ నుండి లోడ్ అవుతాయి.",
    "back": "VIA కు తిరిగి",
    "search": "సంభాషణలను వెతకండి",
    "noAccount": "DeSo ఖాతా కనెక్ట్ కాలేదు",
    "noAccountText": "వ్యక్తిగత సంభాషణలను లోడ్ చేయడానికి DeSo Identity ద్వారా లాగిన్ చేయండి.",
    "loading": "సంభాషణలు లోడ్ అవుతున్నాయి…",
    "unavailable": "సందేశాలు తాత్కాలికంగా అందుబాటులో లేవు.",
    "empty": "సంభాషణలు లేవు.",
    "encrypted": "గుప్తీకరించిన DeSo సందేశం",
    "identityNote": "చదవడం, పంపడం కోసం DeSo Identity గుప్తీకరణను ఉపయోగిస్తుంది. VIA వ్యక్తిగత సందేశాలను నిల్వ చేయదు.",
    "newMessage": "కొత్త సందేశం",
    "selectConversation": "సంభాషణను ఎంచుకోండి",
    "loadMore": "మరిన్ని లోడ్ చేయండి",
    "typeMessage": "సందేశం టైప్ చేయండి…",
    "send": "పంపండి",
    "recipient": "DeSo వినియోగదారు పేరు లేదా పబ్లిక్ కీ",
    "cancel": "రద్దు"
  },
  "bn": {
    "kicker": "VIA · বার্তা",
    "title": "বার্তা",
    "intro": "DeSo-এর মাধ্যমে ব্যক্তিগত কথোপকথন। কথোপকথন সরাসরি DeSo নেটওয়ার্ক থেকে লোড হয়।",
    "back": "VIA-তে ফিরুন",
    "search": "কথোপকথন খুঁজুন",
    "noAccount": "DeSo অ্যাকাউন্ট সংযুক্ত নেই",
    "noAccountText": "ব্যক্তিগত কথোপকথন লোড করতে DeSo Identity দিয়ে লগ ইন করুন।",
    "loading": "কথোপকথন লোড হচ্ছে…",
    "unavailable": "বার্তা সাময়িকভাবে অনুপলব্ধ।",
    "empty": "কোনো কথোপকথন নেই।",
    "encrypted": "এনক্রিপ্ট করা DeSo বার্তা",
    "identityNote": "পড়া ও পাঠানোর জন্য DeSo Identity এনক্রিপশন ব্যবহার করে। VIA ব্যক্তিগত বার্তা সংরক্ষণ করে না।",
    "newMessage": "নতুন বার্তা",
    "selectConversation": "কথোপকথন নির্বাচন করুন",
    "loadMore": "আরও লোড করুন",
    "typeMessage": "বার্তা লিখুন…",
    "send": "পাঠান",
    "recipient": "DeSo ব্যবহারকারীর নাম বা পাবলিক কী",
    "cancel": "বাতিল"
  },
  "mr": {
    "kicker": "VIA · संदेश",
    "title": "संदेश",
    "intro": "DeSo द्वारे खाजगी संभाषणे. संभाषणे थेट DeSo नेटवर्कवरून लोड होतात.",
    "back": "VIA वर परत जा",
    "search": "संभाषणे शोधा",
    "noAccount": "DeSo खाते जोडलेले नाही",
    "noAccountText": "खाजगी संभाषणे लोड करण्यासाठी DeSo Identity ने लॉग इन करा.",
    "loading": "संभाषणे लोड होत आहेत…",
    "unavailable": "संदेश तात्पुरते उपलब्ध नाहीत.",
    "empty": "संभाषणे नाहीत.",
    "encrypted": "एन्क्रिप्ट केलेला DeSo संदेश",
    "identityNote": "वाचण्यासाठी आणि पाठवण्यासाठी DeSo Identity एन्क्रिप्शन वापरते. VIA खाजगी संदेश साठवत नाही.",
    "newMessage": "नवीन संदेश",
    "selectConversation": "संभाषण निवडा",
    "loadMore": "आणखी लोड करा",
    "typeMessage": "संदेश लिहा…",
    "send": "पाठवा",
    "recipient": "DeSo वापरकर्तानाव किंवा सार्वजनिक की",
    "cancel": "रद्द करा"
  },
  "gu": {
    "kicker": "VIA · સંદેશા",
    "title": "સંદેશા",
    "intro": "DeSo દ્વારા ખાનગી વાતચીત. વાતચીત સીધી DeSo નેટવર્કથી લોડ થાય છે.",
    "back": "VIA પર પાછા જાઓ",
    "search": "વાતચીત શોધો",
    "noAccount": "DeSo ખાતું જોડાયેલું નથી",
    "noAccountText": "ખાનગી વાતચીત લોડ કરવા DeSo Identity વડે લૉગ ઇન કરો.",
    "loading": "વાતચીત લોડ થઈ રહી છે…",
    "unavailable": "સંદેશા અસ્થાયી રૂપે ઉપલબ્ધ નથી.",
    "empty": "કોઈ વાતચીત નથી.",
    "encrypted": "એન્ક્રિપ્ટેડ DeSo સંદેશ",
    "identityNote": "વાંચવા અને મોકલવા DeSo Identity એન્ક્રિપ્શન વાપરે છે. VIA ખાનગી સંદેશા સંગ્રહતું નથી.",
    "newMessage": "નવો સંદેશ",
    "selectConversation": "વાતચીત પસંદ કરો",
    "loadMore": "વધુ લોડ કરો",
    "typeMessage": "સંદેશ લખો…",
    "send": "મોકલો",
    "recipient": "DeSo વપરાશકર્તા નામ અથવા જાહેર કી",
    "cancel": "રદ કરો"
  },
  "kn": {
    "kicker": "VIA · ಸಂದೇಶಗಳು",
    "title": "ಸಂದೇಶಗಳು",
    "intro": "DeSo ಮೂಲಕ ಖಾಸಗಿ ಸಂಭಾಷಣೆಗಳು. ಸಂಭಾಷಣೆಗಳು ನೇರವಾಗಿ DeSo ನೆಟ್‌ವರ್ಕ್‌ನಿಂದ ಲೋಡ್ ಆಗುತ್ತವೆ.",
    "back": "VIA ಗೆ ಹಿಂತಿರುಗಿ",
    "search": "ಸಂಭಾಷಣೆಗಳನ್ನು ಹುಡುಕಿ",
    "noAccount": "DeSo ಖಾತೆ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ",
    "noAccountText": "ಖಾಸಗಿ ಸಂಭಾಷಣೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು DeSo Identity ಮೂಲಕ ಲಾಗಿನ್ ಮಾಡಿ.",
    "loading": "ಸಂಭಾಷಣೆಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ…",
    "unavailable": "ಸಂದೇಶಗಳು ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ.",
    "empty": "ಸಂಭಾಷಣೆಗಳಿಲ್ಲ.",
    "encrypted": "ಎನ್‌ಕ್ರಿಪ್ಟ್ ಮಾಡಿದ DeSo ಸಂದೇಶ",
    "identityNote": "ಓದಲು ಮತ್ತು ಕಳುಹಿಸಲು DeSo Identity ಎನ್‌ಕ್ರಿಪ್ಶನ್ ಬಳಸುತ್ತದೆ. VIA ಖಾಸಗಿ ಸಂದೇಶಗಳನ್ನು ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ.",
    "newMessage": "ಹೊಸ ಸಂದೇಶ",
    "selectConversation": "ಸಂಭಾಷಣೆ ಆಯ್ಕೆಮಾಡಿ",
    "loadMore": "ಇನ್ನಷ್ಟು ಲೋಡ್ ಮಾಡಿ",
    "typeMessage": "ಸಂದೇಶ ಬರೆಯಿರಿ…",
    "send": "ಕಳುಹಿಸಿ",
    "recipient": "DeSo ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಸಾರ್ವಜನಿಕ ಕೀ",
    "cancel": "ರದ್ದುಮಾಡಿ"
  },
  "ml": {
    "kicker": "VIA · സന്ദേശങ്ങൾ",
    "title": "സന്ദേശങ്ങൾ",
    "intro": "DeSo വഴിയുള്ള സ്വകാര്യ സംഭാഷണങ്ങൾ. സംഭാഷണങ്ങൾ നേരിട്ട് DeSo നെറ്റ്‌വർക്കിൽ നിന്ന് ലോഡ് ചെയ്യുന്നു.",
    "back": "VIA യിലേക്ക് മടങ്ങുക",
    "search": "സംഭാഷണങ്ങൾ തിരയുക",
    "noAccount": "DeSo അക്കൗണ്ട് ബന്ധിപ്പിച്ചിട്ടില്ല",
    "noAccountText": "സ്വകാര്യ സംഭാഷണങ്ങൾ ലോഡ് ചെയ്യാൻ DeSo Identity വഴി ലോഗിൻ ചെയ്യുക.",
    "loading": "സംഭാഷണങ്ങൾ ലോഡ് ചെയ്യുന്നു…",
    "unavailable": "സന്ദേശങ്ങൾ താൽക്കാലികമായി ലഭ്യമല്ല.",
    "empty": "സംഭാഷണങ്ങളില്ല.",
    "encrypted": "എൻക്രിപ്റ്റ് ചെയ്ത DeSo സന്ദേശം",
    "identityNote": "വായിക്കാനും അയയ്ക്കാനും DeSo Identity എൻക്രിപ്ഷൻ ഉപയോഗിക്കുന്നു. VIA സ്വകാര്യ സന്ദേശങ്ങൾ സൂക്ഷിക്കുന്നില്ല.",
    "newMessage": "പുതിയ സന്ദേശം",
    "selectConversation": "സംഭാഷണം തിരഞ്ഞെടുക്കുക",
    "loadMore": "കൂടുതൽ ലോഡ് ചെയ്യുക",
    "typeMessage": "സന്ദേശം എഴുതുക…",
    "send": "അയയ്ക്കുക",
    "recipient": "DeSo ഉപയോക്തൃനാമം അല്ലെങ്കിൽ പബ്ലിക് കീ",
    "cancel": "റദ്ദാക്കുക"
  },
  "pa": {
    "kicker": "VIA · ਸੁਨੇਹੇ",
    "title": "ਸੁਨੇਹੇ",
    "intro": "DeSo ਰਾਹੀਂ ਨਿੱਜੀ ਗੱਲਬਾਤ। ਗੱਲਬਾਤ ਸਿੱਧੀ DeSo ਨੈੱਟਵਰਕ ਤੋਂ ਲੋਡ ਹੁੰਦੀ ਹੈ।",
    "back": "VIA ਉੱਤੇ ਵਾਪਸ ਜਾਓ",
    "search": "ਗੱਲਬਾਤ ਖੋਜੋ",
    "noAccount": "DeSo ਖਾਤਾ ਜੁੜਿਆ ਨਹੀਂ ਹੈ",
    "noAccountText": "ਨਿੱਜੀ ਗੱਲਬਾਤ ਲੋਡ ਕਰਨ ਲਈ DeSo Identity ਨਾਲ ਲੌਗ ਇਨ ਕਰੋ।",
    "loading": "ਗੱਲਬਾਤ ਲੋਡ ਹੋ ਰਹੀ ਹੈ…",
    "unavailable": "ਸੁਨੇਹੇ ਅਸਥਾਈ ਤੌਰ ਤੇ ਉਪਲਬਧ ਨਹੀਂ ਹਨ।",
    "empty": "ਕੋਈ ਗੱਲਬਾਤ ਨਹੀਂ।",
    "encrypted": "ਇਨਕ੍ਰਿਪਟ ਕੀਤਾ DeSo ਸੁਨੇਹਾ",
    "identityNote": "ਪੜ੍ਹਨ ਅਤੇ ਭੇਜਣ ਲਈ DeSo Identity ਇਨਕ੍ਰਿਪਸ਼ਨ ਵਰਤਦਾ ਹੈ। VIA ਨਿੱਜੀ ਸੁਨੇਹੇ ਸਟੋਰ ਨਹੀਂ ਕਰਦਾ।",
    "newMessage": "ਨਵਾਂ ਸੁਨੇਹਾ",
    "selectConversation": "ਗੱਲਬਾਤ ਚੁਣੋ",
    "loadMore": "ਹੋਰ ਲੋਡ ਕਰੋ",
    "typeMessage": "ਸੁਨੇਹਾ ਲਿਖੋ…",
    "send": "ਭੇਜੋ",
    "recipient": "DeSo ਵਰਤੋਂਕਾਰ ਨਾਮ ਜਾਂ ਪਬਲਿਕ ਕੀ",
    "cancel": "ਰੱਦ ਕਰੋ"
  }
}

function shortKey(value: string) {
  return value ? `${value.slice(0, 8)}…${value.slice(-5)}` : "DeSo"
}

function safeImage(value?: string) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === "https:" ? url.toString() : undefined
  } catch {
    return undefined
  }
}

function threadList(data: ThreadsResponse) {
  if (Array.isArray(data.OrderedContactsWithMessages)) return data.OrderedContactsWithMessages
  if (Array.isArray(data.MessageThreads)) return data.MessageThreads
  if (Array.isArray(data.NewMessageEntries)) return data.NewMessageEntries
  return []
}

function counterpartKey(thread: ThreadEntry, self: string) {
  const keys = [
    thread.SenderInfo?.OwnerPublicKeyBase58Check,
    thread.RecipientInfo?.OwnerPublicKeyBase58Check,
    thread.SenderAccessGroupOwnerPublicKeyBase58Check,
    thread.RecipientAccessGroupOwnerPublicKeyBase58Check,
    thread.SenderPublicKeyBase58Check,
    thread.RecipientPublicKeyBase58Check,
  ].filter((value): value is string => Boolean(value))
  return keys.find((key) => key !== self) ?? keys[0] ?? ""
}

function accessGroupFor(thread: ThreadEntry, owner: string) {
  if (thread.SenderInfo?.OwnerPublicKeyBase58Check === owner) return thread.SenderInfo
  if (thread.RecipientInfo?.OwnerPublicKeyBase58Check === owner) return thread.RecipientInfo
  return undefined
}

function formatThreadTime(nanos?: number) {
  if (!nanos || !Number.isFinite(nanos)) return ""
  const ms = nanos / 1_000_000
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString(undefined, { day: "2-digit", month: "short" })
}

export default function MessagesClient() {
  const { locale } = useUI()
  const [language, setLanguage] = useState<ViaLanguage>("English")
  const [publicKey, setPublicKey] = useState("")
  const [threads, setThreads] = useState<ThreadEntry[]>([])
  const [profiles, setProfiles] = useState<Record<string, Profile>>({})
  const [selectedKey, setSelectedKey] = useState("")
  const [reply, setReply] = useState<{account:string;party:string;timestamp:string}|null>(null)
  const [search, setSearch] = useState("")
  const [mobileConversationOpen, setMobileConversationOpen] = useState(false)
  const [threadMessages, setThreadMessages] = useState<ThreadEntry[]>([])
  const [threadLoading, setThreadLoading] = useState(false)
  const [threadError, setThreadError] = useState("")
  const [threadHasMore, setThreadHasMore] = useState(false)
  const [decryptedMessages, setDecryptedMessages] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [draft, setDraft] = useState("")
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState("")
  const [newMessageOpen, setNewMessageOpen] = useState(false)
  const [recipientInput, setRecipientInput] = useState("")
  const [recipientResults, setRecipientResults] = useState<Profile[]>([])
  const [recipientLoading, setRecipientLoading] = useState(false)

  useEffect(() => {
    const syncLanguage = () => setLanguage(readViaLocalSettings().interfaceLanguage)
    syncLanguage()
    void viaModernIdentity.currentUser().then((user) => setPublicKey(user?.publicKey ?? ""))
    const unsubscribeIdentity = viaModernIdentity.subscribe((user) => setPublicKey(user?.publicKey ?? ""))
    window.addEventListener(VIA_SETTINGS_EVENT, syncLanguage)

    return () => {
      window.removeEventListener(VIA_SETTINGS_EVENT, syncLanguage)
      unsubscribeIdentity()
    }
  }, [])

  useEffect(() => {
    if (!publicKey) {
      setThreads([])
      setProfiles({})
      setSelectedKey("")
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setError("")
    void getDMThreads({ UserPublicKeyBase58Check: publicKey }, { nodeURI: "https://node.deso.org" })
      .then((result) => {
        if (controller.signal.aborted) return
        const data = result as unknown as ThreadsResponse
        const nextThreads = threadList(data)
        setThreads(nextThreads)
        setProfiles(data.PublicKeyToProfileEntryResponse ?? data.PublicKeyToProfileEntry ?? {})
        const first = nextThreads[0] ? counterpartKey(nextThreads[0], publicKey) : ""
        setSelectedKey((current) => current || first)
      })
      .catch((reason) => {
        if (!controller.signal.aborted && !(reason instanceof DOMException && reason.name === "AbortError")) setError("MESSAGES_UNAVAILABLE")
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [publicKey])

  const t = EXTRA_COPY[locale] ?? COPY[language] ?? COPY.English

  const rows = useMemo(() => threads.map((thread, index) => {
    const key = counterpartKey(thread, publicKey)
    const profile = profiles[key]
    const name = profile?.Username ? `@${profile.Username}` : shortKey(key)
    return { thread, key, profile, name, index }
  }).filter((row) => {
    const needle = search.trim().toLowerCase()
    return !needle || row.name.toLowerCase().includes(needle) || row.key.toLowerCase().includes(needle)
  }), [threads, profiles, publicKey, search])

  const selected = rows.find((row) => row.key === selectedKey) ?? rows[0]
  const activeReply = reply?.account === publicKey && reply.party === selected?.key ? reply : null
  useEffect(() => { setReply(null) }, [publicKey, selected?.key])

  useEffect(() => {
    if (!publicKey || !selected) {
      setThreadMessages([])
      setThreadError("")
      setThreadLoading(false)
      return
    }

    const userGroup = accessGroupFor(selected.thread, publicKey)
    const partyGroup = accessGroupFor(selected.thread, selected.key)
    if (!userGroup?.AccessGroupKeyName || !partyGroup?.AccessGroupKeyName) {
      setThreadMessages([])
      setThreadError("")
      setThreadLoading(false)
      return
    }

    const controller = new AbortController()
    setThreadLoading(true)
    setThreadError("")
    void getPaginatedDMThread({
        UserGroupOwnerPublicKeyBase58Check: publicKey,
        UserGroupKeyName: userGroup.AccessGroupKeyName,
        PartyGroupOwnerPublicKeyBase58Check: selected.key,
        PartyGroupKeyName: partyGroup.AccessGroupKeyName,
        StartTimeStampString: (Date.now() * 1_000_000).toString(),
        MaxMessagesToFetch: 25,
      }, { nodeURI: "https://node.deso.org" })
      .then((result) => {
        if (controller.signal.aborted) return
        const data = result as unknown as DMThreadResponse
        const messages = Array.isArray(data.ThreadMessages) ? data.ThreadMessages : []
        setThreadMessages(messages)
        setThreadHasMore(messages.length === 25)
      })
      .catch((reason) => {
        if (!controller.signal.aborted && !(reason instanceof DOMException && reason.name === "AbortError")) setThreadError("MESSAGES_UNAVAILABLE")
      })
      .finally(() => { if (!controller.signal.aborted) setThreadLoading(false) })

    return () => controller.abort()
  }, [publicKey, selected?.key, selected?.thread])

  useEffect(() => {
    if (!publicKey || threadMessages.length === 0) {
      setDecryptedMessages({})
      return
    }

    let cancelled = false
    void Promise.all(threadMessages.map(async (message) => {
      const encryptedHex = message.MessageInfo?.EncryptedText ?? message.EncryptedText
      if (!encryptedHex || !message.MessageInfo || !message.SenderInfo || !message.RecipientInfo || !message.ChatType) return null

      const decrypted = await viaModernIdentity.decryptMessage(message as Parameters<typeof viaModernIdentity.decryptMessage>[0])
      return [encryptedHex, decrypted] as const
    }))
      .then((entries) => {
        if (cancelled) return
        setDecryptedMessages(Object.fromEntries(entries.filter((entry): entry is readonly [string, string] => entry !== null)))
      })
      .catch(() => {
        if (!cancelled) setDecryptedMessages({})
      })

    return () => { cancelled = true }
  }, [publicKey, threadMessages])

  const loadMoreMessages = async () => {
    if (!publicKey || !selected || threadLoading || !threadHasMore || threadMessages.length === 0) return
    const userGroup = accessGroupFor(selected.thread, publicKey)
    const partyGroup = accessGroupFor(selected.thread, selected.key)
    const oldestTimestampString = threadMessages.at(-1)?.MessageInfo?.TimestampNanosString
    if (!userGroup?.AccessGroupKeyName || !partyGroup?.AccessGroupKeyName || !oldestTimestampString) return

    setThreadLoading(true)
    setThreadError("")
    try {
      const data = await getPaginatedDMThread({
          UserGroupOwnerPublicKeyBase58Check: publicKey,
          UserGroupKeyName: userGroup.AccessGroupKeyName,
          PartyGroupOwnerPublicKeyBase58Check: selected.key,
          PartyGroupKeyName: partyGroup.AccessGroupKeyName,
          StartTimeStampString: oldestTimestampString,
          MaxMessagesToFetch: 25,
        }, { nodeURI: "https://node.deso.org" }) as unknown as DMThreadResponse
      const next = Array.isArray(data.ThreadMessages) ? data.ThreadMessages : []
      setThreadMessages((current) => [...current, ...next])
      setThreadHasMore(next.length === 25)
    } catch {
      setThreadError("MESSAGES_UNAVAILABLE")
    } finally {
      setThreadLoading(false)
    }
  }


  const searchRecipients = async () => {
    const query = recipientInput.trim()
    if (!publicKey || !query || recipientLoading) return
    setRecipientLoading(true)
    setSendError("")
    try {
      if (/^[1-9A-HJ-NP-Za-km-z]{20,100}$/.test(query)) {
        setRecipientResults([{ PublicKeyBase58Check: query }])
        return
      }
      const data = await getProfiles({
          PublicKeyBase58Check: "",
          Username: "",
          UsernamePrefix: query.replace(/^@/, ""),
          Description: "",
          OrderBy: "",
          NumToFetch: 10,
          ReaderPublicKeyBase58Check: publicKey,
          ModerationType: "",
          FetchUsersThatHODL: false,
          AddGlobalFeedBool: false,
        }, { nodeURI: "https://node.deso.org" }) as unknown as { ProfilesFound?: Profile[] | null }
      setRecipientResults((data.ProfilesFound ?? []).filter((profile) => profile.PublicKeyBase58Check && profile.PublicKeyBase58Check !== publicKey))
    } catch {
      setSendError("MESSAGES_UNAVAILABLE")
      setRecipientResults([])
    } finally {
      setRecipientLoading(false)
    }
  }

  const startConversation = async (profile: Profile) => {
    const recipientKey = profile.PublicKeyBase58Check
    if (!publicKey || !recipientKey || recipientKey === publicKey) return
    setSendError("")
    try {
      const groups = await getViaDefaultDMGroups(publicKey, recipientKey)
      const syntheticThread: ThreadEntry = { SenderInfo: groups.sender, RecipientInfo: groups.recipient }
      setProfiles((current) => ({ ...current, [recipientKey]: profile }))
      setThreads((current) => [syntheticThread, ...current.filter((thread) => counterpartKey(thread, publicKey) !== recipientKey)])
      setSelectedKey(recipientKey)
      setNewMessageOpen(false)
      setRecipientInput("")
      setRecipientResults([])
      setMobileConversationOpen(true)
    } catch {
      setSendError("MESSAGES_UNAVAILABLE")
    }
  }

  const sendCurrentMessage = async () => {
  const message = draft.trim()
  if (!publicKey || !selected || !message || sending) return
  const senderGroup = accessGroupFor(selected.thread, publicKey)
  const recipientGroup = accessGroupFor(selected.thread, selected.key)
  if (!senderGroup?.AccessGroupPublicKeyBase58Check || !senderGroup.AccessGroupKeyName || !recipientGroup?.AccessGroupPublicKeyBase58Check || !recipientGroup.AccessGroupKeyName) {
    setSendError("MESSAGES_UNAVAILABLE")
    return
  }

  setSending(true)
  setSendError("")
  try {
    const encryptedMessage = await viaModernIdentity.encryptMessage(recipientGroup.AccessGroupPublicKeyBase58Check, message)
    await sendViaDMTransaction(senderGroup, recipientGroup, encryptedMessage, activeReply?.timestamp)
    setDraft("")
    const refreshed = await getPaginatedDMThread({
        UserGroupOwnerPublicKeyBase58Check: publicKey,
        UserGroupKeyName: senderGroup.AccessGroupKeyName,
        PartyGroupOwnerPublicKeyBase58Check: selected.key,
        PartyGroupKeyName: recipientGroup.AccessGroupKeyName,
        StartTimeStampString: (Date.now() * 1_000_000).toString(),
        MaxMessagesToFetch: 25,
      }, { nodeURI: "https://node.deso.org" }).catch(() => null)
    if (refreshed) {
      const data = refreshed as unknown as DMThreadResponse
      const messages = Array.isArray(data.ThreadMessages) ? data.ThreadMessages : []
      setThreadMessages(messages)
      setThreadHasMore(messages.length === 25)
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : ""
    setSendError(detail.startsWith("DeSo Identity") || detail.includes("messaging-key authorization") || detail.includes("credentials") ? detail : "MESSAGES_UNAVAILABLE")
  } finally {
    setSending(false)
  }
  }
  return (
    <main className="via-messages-page min-h-screen px-4 py-6 text-zinc-100 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="via-messages-page-header mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8fd4a9]">{t.kicker}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{t.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">{t.intro}</p>
          </div>

        </header>
        {publicKey && <ViaGroupChat key={publicKey} publicKey={publicKey} language={language} />}

        {!publicKey ? (
          <section className="via-messages-login rounded-[16px] border border-zinc-800 bg-zinc-950/50 p-4 sm:p-6">
            <ParticipationGate title={t.noAccount} text={t.noAccountText} compact />
          </section>
        ) : (
          <>
            <div className="via-messages-panel grid min-h-[620px] overflow-hidden rounded-[18px] border border-[#8fd4a9]/25 lg:grid-cols-[360px_minmax(0,1fr)]">
              <aside className="via-messages-inbox border-b border-zinc-800 lg:border-b-0 lg:border-r">
                <div className="via-messages-search flex items-center gap-2 border-b border-[#8fd4a9]/20 p-3">
                  <Search className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.search} className="min-w-0 flex-1 rounded-[10px] border border-zinc-800 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8fd4a9]/50" />
                  <button type="button" onClick={() => { setNewMessageOpen((open) => !open); setRecipientResults([]); setSendError("") }} title={t.newMessage} aria-label={t.newMessage} className="grid h-10 w-10 place-items-center rounded-[10px] border border-[#8fd4a9]/30 text-[#9adbb2]"><SquarePen className="h-4 w-4" aria-hidden="true" /></button>
                </div>
                {newMessageOpen ? <div className="border-b border-zinc-800 p-3">
                  <div className="flex gap-2"><input value={recipientInput} onChange={(event) => setRecipientInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void searchRecipients() }} placeholder={t.recipient} className="min-w-0 flex-1 rounded-[10px] border border-zinc-800 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8fd4a9]/50" /><button type="button" onClick={() => void searchRecipients()} disabled={!recipientInput.trim() || recipientLoading} className="rounded-[10px] border border-[#8fd4a9]/30 px-3 text-sm text-[#9adbb2] disabled:opacity-40"><Search className="h-4 w-4" /></button></div>
                  {recipientResults.length ? <div className="mt-2 max-h-48 overflow-y-auto rounded-[10px] border border-zinc-800">{recipientResults.map((profile, index) => { const key = profile.PublicKeyBase58Check ?? ""; const name = profile.Username ? `@${profile.Username}` : shortKey(key); return <button key={key || index} type="button" onClick={() => void startConversation(profile)} className="flex w-full items-center gap-2 border-b border-zinc-900 px-3 py-2 text-left text-sm last:border-b-0 hover:bg-white/[.03]"><span className="min-w-0 flex-1 truncate">{name}</span><span className="text-[10px] text-zinc-600">{shortKey(key)}</span></button> })}</div> : null}
                  <button type="button" onClick={() => { setNewMessageOpen(false); setRecipientResults([]) }} className="mt-2 text-xs text-zinc-500">{t.cancel}</button>
                </div> : null}
                <div className="max-h-[560px] overflow-y-auto">
                  {loading ? <p className="p-4 text-sm text-zinc-500">{t.loading}</p> : null}
                  {error ? <p className="p-4 text-sm text-amber-300">{t.unavailable}</p> : null}
                  {!loading && !error && rows.length === 0 ? <p className="p-4 text-sm text-zinc-500">{t.empty}</p> : null}
                  {rows.map(({ thread, key, profile, name, index }) => {
                    const image = safeImage(profile?.ProfilePic)
                    const active = (selected?.key ?? selectedKey) === key
                    return (
                      <button key={key || index} type="button" onClick={() => { setSelectedKey(key); setMobileConversationOpen(true) }} className={`flex w-full items-center gap-3 border-b border-zinc-900 px-4 py-3 text-left transition-colors ${active ? "bg-white/[.06]" : "hover:bg-white/[.03]"}`}>
                        {image ? <img src={image} alt="" className="h-10 w-10 rounded-full object-cover" referrerPolicy="no-referrer" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#173326] text-sm font-bold text-[#9adbb2]">{name.replace(/^@/, "").slice(0,1).toUpperCase()}</span>}
                        <span className="min-w-0 flex-1">
                          <strong className="block truncate text-sm text-zinc-100">{name}</strong>
                          <span className="block truncate text-xs text-zinc-500">{t.encrypted}</span>
                        </span>
                        <span className="text-[10px] text-zinc-600">{formatThreadTime(thread.MessageInfo?.TimestampNanos ?? thread.TimestampNanos)}</span>
                      </button>
                    )
                  })}
                </div>
              </aside>

              <section className={`via-messages-conversation flex min-h-[420px] flex-col ${mobileConversationOpen ? "via-messages-conversation-open" : ""}`}>
                {selected ? (
                  <>
                    <div className="flex items-center gap-3 border-b border-zinc-800 px-5 py-4">
                      <button type="button" onClick={() => setMobileConversationOpen(false)} aria-label={t.back} className="via-messages-thread-back hidden h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-zinc-800 text-zinc-300"><ArrowLeft className="h-4 w-4" aria-hidden="true" /></button>
                      <div className="min-w-0"><strong className="block truncate text-base">{selected.name}</strong>
                      <p className="mt-1 truncate text-xs text-zinc-500">{shortKey(selected.key)}</p></div>
                    </div>
                    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
                      {threadHasMore && threadMessages.length > 0 ? <button type="button" onClick={() => void loadMoreMessages()} disabled={threadLoading} className="mx-auto rounded-[10px] border border-[#8fd4a9]/30 px-4 py-2 text-sm text-[#9adbb2] disabled:opacity-50">{threadLoading ? t.loading : t.loadMore}</button> : null}
                      {threadLoading && threadMessages.length === 0 ? <p className="m-auto text-sm text-zinc-500">{t.loading}</p> : null}
                      {threadError ? <p className="m-auto text-sm text-amber-300">{t.unavailable}</p> : null}
                      {!threadLoading && !threadError && threadMessages.length === 0 ? <p className="m-auto text-sm text-zinc-500">{t.identityNote}</p> : null}
                      {[...threadMessages].reverse().map((message, index) => {
                        const encryptedHex = message.MessageInfo?.EncryptedText ?? message.EncryptedText ?? ""
                        const body = decryptedMessages[encryptedHex] || t.encrypted
                        const routing = decryptedMessages[encryptedHex] ? readRichMessageRouting(message.MessageInfo?.ExtraData) : null
                        const replyMessage = routing?.replyTo ? threadMessages.find(entry => entry.MessageInfo?.TimestampNanosString === routing.replyTo) : undefined
                        const replyBody = replyMessage ? decryptedMessages[replyMessage.MessageInfo?.EncryptedText ?? replyMessage.EncryptedText ?? ""] : undefined
                        const mine = (message.SenderInfo?.OwnerPublicKeyBase58Check ?? message.SenderPublicKeyBase58Check) === publicKey
                        return <div key={`${encryptedHex.slice(0,16)}-${index}`} className={`max-w-[78%] rounded-[16px] px-4 py-3 text-sm leading-6 ${mine ? "ml-auto border border-[#8fd4a9]/25 bg-transparent text-zinc-100" : "mr-auto border border-zinc-800 bg-transparent text-zinc-200"}`}>{routing?.replyTo && <span className="block truncate border-l-2 border-zinc-500 pl-2 text-xs text-zinc-400" aria-label={replyLabels[language].action}>&#8618; {replyBody?.slice(0,160) || t.encrypted}</span>}<p className="whitespace-pre-wrap break-words">{body}</p>{selected && decryptedMessages[encryptedHex] && /^[1-9][0-9]{0,19}$/.test(message.MessageInfo?.TimestampNanosString ?? "") && counterpartKey(message,publicKey) === selected.key && <button type="button" disabled={sending} aria-label={replyLabels[language].action} className="min-h-11 px-2 text-zinc-400" onClick={()=>setReply({account:publicKey,party:selected.key,timestamp:message.MessageInfo!.TimestampNanosString!})}>&#8618;</button>}</div>
                      })}
                    </div>
                    <div className="border-t border-zinc-800 p-4">
                      {activeReply && <div className="flex items-center gap-2 text-xs text-zinc-400"><span>&#8618; {replyLabels[language].selected}</span><button type="button" disabled={sending} onClick={()=>setReply(null)} className="min-h-11 px-2">{t.cancel}</button></div>}
<div className="flex gap-2">
                        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} maxLength={5000} placeholder={t.typeMessage} className="min-w-0 flex-1 resize-none rounded-[12px] border border-zinc-800 bg-transparent px-3 py-2 text-sm text-zinc-200 outline-none focus:border-[#8fd4a9]/50" />
                        <button type="button" onClick={() => void sendCurrentMessage()} disabled={!draft.trim() || sending} title={t.identityNote} className="rounded-[12px] border border-[#8fd4a9]/25 px-4 text-sm font-semibold text-[#9adbb2] disabled:border-zinc-800 disabled:text-zinc-600">{sending ? "…" : t.send}</button>
                      </div>
                    </div>
                    {sendError ? <p className="px-4 pb-3 text-xs text-amber-300">{t.unavailable}</p> : null}
                  </>
                ) : (
                  <div className="grid flex-1 place-items-center p-6 text-sm text-zinc-500">{t.selectConversation}</div>
                )}
              </section>
            </div>

            <p className="mt-3 text-xs leading-5 text-zinc-600">{t.identityNote}</p>
          </>
        )}
      </div>
      <style>{`
        .via-messages-page { position: relative; isolation: isolate; overflow-x: hidden; background: #050705; }
        .via-messages-page > div { position: relative; }
        .via-messages-panel { background: transparent; backdrop-filter: none; }
        .via-messages-page button, .via-messages-page input, .via-messages-page textarea { background-color: transparent; }
        .via-messages-page button { border-color: rgba(143,212,169,.28); }
        .via-messages-page input, .via-messages-page textarea { border-color: rgba(143,212,169,.22); }
        @media (min-width: 1025px) {
          .via-messages-page { padding-left: 40px; padding-right: 40px; }
          .via-messages-inbox > div:last-child { max-height: 70vh; }
          .via-messages-conversation { min-height: 70vh; }
        }
        @media (min-width: 768px) and (max-width: 1024px) {
          .via-messages-page { padding-left: 20px; padding-right: 20px; }
          .via-messages-inbox > div:last-child { max-height: 68vh; }
          .via-messages-conversation { min-height: 68vh; }
        }
        @media (max-width: 767px) {
          .via-messages-page { padding-left: 10px !important; padding-right: 10px !important; }
          .via-messages-panel { min-height: 0 !important; width: 100%; }
          .via-messages-page-header { margin-bottom: 12px; align-items: center; }\n          .via-messages-login { padding: 12px !important; }\n          .via-messages-login > * { margin: 0 !important; }
          .via-messages-page-header h1 { font-size: 24px; margin-top: 4px; }
          .via-messages-page-header p:not(.text-xs) { display: none; }
          .via-messages-back { width: 40px; min-height: 40px; padding: 0; justify-content: center; border-radius: 12px; }
          .via-messages-back span { display: none; }
          .via-messages-inbox { border-bottom: 0; }
          .via-messages-search { position: sticky; top: 0; z-index: 2; background: rgba(5,8,7,.96); }
          .via-messages-conversation { display: none; min-height: 360px; }
          .via-messages-conversation.via-messages-conversation-open { display: flex; }
          .via-messages-conversation-open + * { display: none; }
          .via-messages-inbox:has(+ .via-messages-conversation-open) { display: none; }
          .via-messages-thread-back { display: grid; }
          .via-messages-conversation { width: 100%; min-width: 0; }
          .via-messages-conversation textarea { min-width: 0; }
        }
        @media (max-width: 390px) {
          .via-messages-page { padding-left: 8px !important; padding-right: 8px !important; }
          .via-messages-search { padding: 8px !important; gap: 6px !important; }
          .via-messages-conversation > div:first-child { padding-left: 10px !important; padding-right: 10px !important; }
          .via-messages-conversation > div:nth-last-child(2) { padding: 10px !important; }
        }
      `}</style>
    </main>
  )
}

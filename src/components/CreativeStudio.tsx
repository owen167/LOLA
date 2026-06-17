import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, Image as ImageIcon, Upload, Loader2, Play, AlertCircle, 
  HelpCircle, CheckCircle2, Sliders, RefreshCw, Layers, FileVideo, 
  Eye, CornerDownLeft, Download, ZoomIn, Plus
} from 'lucide-react';
import { User } from '../types.ts';

interface CreativeStudioProps {
  user: User | null;
  authToken: string | null;
  lang: 'en' | 'ar';
}

export function CreativeStudio({ user, authToken, lang }: CreativeStudioProps) {
  const [activeTab, setActiveTab] = useState<'generation' | 'analysis'>('generation');
  
  // Image Generation States
  const [imageModel, setImageModel] = useState<'gemini-3.1-flash-image-preview' | 'gemini-3-pro-image-preview'>('gemini-3.1-flash-image-preview');
  const [imageSize, setImageSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16' | '4:3' | '3:4'>('1:1');
  const [prompt, setPrompt] = useState<string>('');
  const [editMode, setEditMode] = useState<boolean>(false);
  const [sourceImageBase64, setSourceImageBase64] = useState<string | null>(null);
  const [sourceImageName, setSourceImageName] = useState<string>('');
  const [editedMimeType, setEditedMimeType] = useState<string>('image/png');
  
  const [generationLoading, setGenerationLoading] = useState<boolean>(false);
  const [outputImageUrl, setOutputImageUrl] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [generationSteps, setGenerationSteps] = useState<string[]>([]);

  // Media Analysis States
  const [mediaFileBase64, setMediaFileBase64] = useState<string | null>(null);
  const [mediaFileName, setMediaFileName] = useState<string>('');
  const [mediaFileType, setMediaFileType] = useState<'image' | 'video' | null>(null);
  const [mediaMimeType, setMediaMimeType] = useState<string>('');
  const [analysisPrompt, setAnalysisPrompt] = useState<string>('');
  const [analysisLoading, setAnalysisLoading] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);

  // File Upload Drag Hover States
  const [isDraggingGen, setIsDraggingGen] = useState<boolean>(false);
  const [isDraggingAnal, setIsDraggingAnal] = useState<boolean>(false);

  const fileInputGenRef = useRef<HTMLInputElement>(null);
  const fileInputAnalRef = useRef<HTMLInputElement>(null);

  const isRtl = lang === 'ar';

  // Helper translations for Creative Studio
  const t = {
    studioTitle: isRtl ? "مختبر لولا الإبداعي ميديا" : "Lola's Creative Lab & Media Studio",
    studioSubtitle: isRtl 
      ? "توليد صور بجودة فائقة، تعديل لقطاتك بلمسة فنية، وتحليل ملفات الميديا بذكاء جيرود التفكيري." 
      : "Synthesize high-fidelity images, edit visual scenes with natural prompts, and run intelligence media diagnoses on photos or videos.",
    tabCreativeGen: isRtl ? "استوديو الصور الإبداعي" : "Creative Image Studio",
    tabMediaAnalysis: isRtl ? "عدسة الميديا والتحليل" : "Vision & Video Lens",
    
    // Image Generation View
    promptLabel: isRtl ? "اكتب وصفاً تخيلياً لما تريد صنعه" : "Describe what you want to create",
    promptPlaceholder: isRtl 
      ? "مثال: لوحة زيتية لشخصية كرتونية لطيفة لولا ترتدي رداء الفضاء على كوكب المريخ..." 
      : "e.g. A gorgeous cyberpunk rendering of a cute girl named Lola exploring Paris under pastel violet skies...",
    modelLabel: isRtl ? "نموذج الرسم المفضل" : "Select Creative Engine",
    modelFlashDesc: isRtl ? "سريع، ذكي ورائع للاستخدام المتكرر" : "High-speed, smart & versatile image builder",
    modelProDesc: isRtl ? "جودة احترافية عالية جداً تدعم الأحجام الضخمة" : "Pro-tier aesthetics with multi-scale details",
    resolutionLabel: isRtl ? "دقة وأبعاد الصورة" : "Select Target Quality (Size)",
    aspectLabel: isRtl ? "نسبة الأبعاد (Aspect Ratio)" : "Select Scene Aspect Ratio",
    editImageToggle: isRtl ? "الوضع الذكي: تعديل صورة حالية" : "Inpaint/Edit mode: Modify existing image",
    dragDropPic: isRtl ? "اسحب وأفلت صورتك هنا لكي تقوم لولا بتعديلها" : "Drag & drop an image here, or browse to apply modifications",
    editPromptPlaceholder: isRtl 
      ? "اكتب التعديل المطلوب: مثال 'أضف في الخلفية برج إيفل مضيئاً باللون الوردي'" 
      : "e.g. 'Can you put glowing violet angel wings on her?'",
    generateBtn: isRtl ? "توليد اللوحة الفنية ✨" : "Synthesize Creative Frame ✨",
    applyEditBtn: isRtl ? "تطبيق التعديلات الذكية 🎨" : "Synthesize Scene Edit 🎨",
    visualResult: isRtl ? "اللقطة الفنية الناتجة" : "Generated Visual Output",
    downloadBtn: isRtl ? "تنزيل الصورة بجودة كاملة" : "Download Full Quality",
    noImageYet: isRtl ? "الخلاصة الإبداعية فارغة، أطلق العنان لمخيلتك بالنموذج المطلوب!" : "Visual canvas is resting. Type a creative prompt or upload an image to synthesize!",

    // Analysis View
    analysisUploadLabel: isRtl ? "اسحب وأفلت لقطة صورة أو فيديو قصير هنا" : "Drag and drop any photo or video file here",
    analysisPromptLabel: isRtl ? "ما هو سؤالك أو الطلب المراد تنفيذه؟" : "Describe your request or question",
    analysisPromptPlaceholder: isRtl 
      ? "مثال: صف المشهد، استخرج النصوص، لخص أحداث الفيديو بالتفصيل..." 
      : "e.g. Analyze this clip and summarize any key events, or explain what is in the picture...",
    btnAnalyze: isRtl ? "تحليل بذكاء Gemini Pro 👁️" : "Analyze Media Context 👁️",
    analysisLoadingText: isRtl ? "جاري معالجة وفهم كود الميديا..." : "Streaming media bytes through Gemini cognitive channels...",
    analysisResultLabel: isRtl ? "تقرير التحليل المستخرج" : "Media Diagnostics Report",
    uploadedFileBadge: isRtl ? "ملف ميديا نشط:" : "Loaded context file:"
  };

  // Convert File to Base64 Utility
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const resultStr = reader.result as string;
        // Strip data prefix: 'data:image/png;base64,...'
        const base64 = resultStr.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  // File Drop/Upload Handlers
  const handleGenFileChange = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert(isRtl ? "الرجاء رفع ملف صورة فقط لتعديله!" : "Please upload image files only for editing!");
      return;
    }
    setEditedMimeType(file.type);
    setSourceImageName(file.name);
    try {
      const b64 = await fileToBase64(file);
      setSourceImageBase64(b64);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAnalFileChange = async (file: File) => {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      alert(isRtl ? "يمكنك رفع صور وفيديوهات فقط!" : "You must upload a valid photo or video file!");
      return;
    }
    setMediaMimeType(file.type);
    setMediaFileName(file.name);
    setMediaFileType(isImage ? 'image' : 'video');
    try {
      const b64 = await fileToBase64(file);
      setMediaFileBase64(b64);
    } catch (e) {
      console.error(e);
    }
  };

  const executeImageGeneration = async () => {
    if (!prompt.trim()) return;
    setGenerationLoading(true);
    setErrorNotice(null);
    setOutputImageUrl(null);
    setGenerationSteps([
      isRtl ? "تهيئة قنوات الاتصال برباط قاعدة البيانات..." : "Initializing server-side secure gateway session...",
      isRtl ? `طلب تفويض استخدام النموذج: ${imageModel === 'gemini-3-pro-image-preview' ? 'Imagen Pro 3' : 'Gemini Image Flash'}` : `Requesting model authorization: ${imageModel === 'gemini-3-pro-image-preview' ? 'Imagen Pro 3' : 'Gemini Image Flash'}`,
      isRtl ? `تحديد الأبعاد: ${imageSize} ونسبة تناسق المشهد: ${aspectRatio}` : `Setting image parameters: Size is ${imageSize}, aspect ratio ${aspectRatio}...`,
      editMode ? (isRtl ? "جاري دمج الصورة الأصلية المرفوعة..." : "Streaming initial canvas as inpaint frame...") : (isRtl ? "توليف البكسلات الذكية بناءً على نص الوصف..." : "Synthesizing pixels based on descriptive prompts...")
    ]);

    try {
      const endpoint = '/api/gemini/generate-image';
      const bodyPayload = {
        model: imageModel,
        prompt: prompt.trim(),
        imageSize,
        aspectRatio,
        editMode,
        sourceImage: editMode ? sourceImageBase64 : undefined,
        mimeType: editMode ? editedMimeType : undefined
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(bodyPayload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Generation process reached timeout or server busy.");
      }

      setGenerationSteps(prev => [...prev, isRtl ? "فك تشفير البيانات الثنائية وتصدير الصورة..." : "Processing binary image stream decoded from Gemini..."]);
      setOutputImageUrl(data.imageUrl);
      setGenerationSteps(prev => [...prev, isRtl ? "تم الانتهاء بنجاح! اللوحة الفنية جاهزة." : "Success! Visual frame completed successfully."]);
    } catch (err: any) {
      console.error(err);
      setErrorNotice(err.message || "Cognitive server is currently busy or rate-limited. Please retry in a few seconds.");
    } finally {
      setGenerationLoading(false);
    }
  };

  const executeMediaAnalysis = async () => {
    if (!mediaFileBase64) return;
    setAnalysisLoading(true);
    setAnalysisResult(null);
    
    try {
      const response = await fetch('/api/gemini/analyze-media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          mediaData: mediaFileBase64,
          mimeType: mediaMimeType,
          fileType: mediaFileType,
          prompt: analysisPrompt || (mediaFileType === 'video' ? "Analyze the key events of this video and summarize them." : "Please describe what is happening in this image."),
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Media diagnostics model faced an issue processing files.");
      }

      setAnalysisResult(data.analysis);
    } catch (err: any) {
      console.error(err);
      alert(err.message);
    } finally {
      setAnalysisLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Premium Header Widget */}
      <div className="flex flex-col md:flex-row md:items-center justify-between p-8 rounded-3xl bg-white border border-violet-100 shadow-sm gap-4 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-violet-550/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="space-y-2 relative z-10 text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 text-violet-700 text-xs font-bold rounded-full border border-violet-100">
            <Sparkles className="w-3.5 h-3.5" />
            {isRtl ? "بوابة جيرود الإبداعية" : "Jerod Media Gateway Native"}
          </div>
          <h2 className="text-2xl font-black text-slate-850 tracking-tight flex items-center gap-2">
            {t.studioTitle}
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
            {t.studioSubtitle}
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100/70 p-1 rounded-2xl border border-slate-200/50 self-start md:self-center h-fit max-w-sm flex-shrink-0">
          <button
            onClick={() => setActiveTab('generation')}
            className={`px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'generation' 
                ? 'bg-violet-600 text-white shadow-md shadow-violet-200' 
                : 'text-slate-500 hover:text-violet-600'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            {t.tabCreativeGen}
          </button>
          <button
            onClick={() => setActiveTab('analysis')}
            className={`px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'analysis' 
                ? 'bg-violet-600 text-white shadow-md shadow-violet-200' 
                : 'text-slate-500 hover:text-violet-600'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {t.tabMediaAnalysis}
          </button>
        </div>
      </div>

      {/* Tabs Layout panel */}
      <AnimatePresence mode="wait">
        {activeTab === 'generation' ? (
          <motion.div
            key="generation-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* Control Panel (left side 5 cols) */}
            <div className="lg:col-span-5 bg-white border border-violet-100 rounded-3xl p-6.5 space-y-6 h-fit text-left">
              <div className="flex items-center gap-2 border-b border-violet-100/50 pb-3">
                <Sliders className="w-4 h-4 text-violet-550" />
                <span className="font-bold text-slate-850 text-sm uppercase tracking-wide">Creative Directives</span>
              </div>

              {/* Model Choice Type */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">{t.modelLabel}</label>
                <div className="grid grid-cols-1 gap-2.5">
                  <div
                    onClick={() => setImageModel('gemini-3.1-flash-image-preview')}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex gap-3 items-start select-none ${
                      imageModel === 'gemini-3.1-flash-image-preview'
                        ? 'border-violet-500 bg-violet-50/40 shadow-sm'
                        : 'border-slate-200 hover:border-violet-200 bg-white'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 mt-0.5 flex items-center justify-center flex-shrink-0 ${
                      imageModel === 'gemini-3.1-flash-image-preview' ? 'border-violet-600' : 'border-slate-300'
                    }`}>
                      {imageModel === 'gemini-3.1-flash-image-preview' && <div className="w-2 h-2 rounded-full bg-violet-600"></div>}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">gemini-3.1-flash-image-preview</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{t.modelFlashDesc}</span>
                    </div>
                  </div>

                  <div
                    onClick={() => setImageModel('gemini-3-pro-image-preview')}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex gap-3 items-start select-none ${
                      imageModel === 'gemini-3-pro-image-preview'
                        ? 'border-violet-500 bg-violet-50/40 shadow-sm'
                        : 'border-slate-200 hover:border-violet-200 bg-white'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 mt-0.5 flex items-center justify-center flex-shrink-0 ${
                      imageModel === 'gemini-3-pro-image-preview' ? 'border-violet-600' : 'border-slate-300'
                    }`}>
                      {imageModel === 'gemini-3-pro-image-preview' && <div className="w-2 h-2 rounded-full bg-violet-600"></div>}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">gemini-3-pro-image-preview</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{t.modelProDesc}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Edit Existing Image Toggle */}
              <div className="pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editMode}
                    onChange={(e) => setEditMode(e.target.checked)}
                    className="w-4 h-4 rounded text-violet-600 border-slate-300 focus:ring-violet-400 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-violet-550" />
                    {t.editImageToggle}
                  </span>
                </label>
              </div>

              {/* Edit Mode Content (Uploaded File section) */}
              <AnimatePresence>
                {editMode && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden space-y-3"
                  >
                    <div
                      onDragOver={(e) => { e.preventDefault(); setIsDraggingGen(true); }}
                      onDragLeave={() => setIsDraggingGen(false)}
                      onDrop={(e) => { e.preventDefault(); setIsDraggingGen(false); if(e.dataTransfer.files?.[0]) handleGenFileChange(e.dataTransfer.files[0]); }}
                      onClick={() => fileInputGenRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
                        isDraggingGen ? 'border-violet-500 bg-violet-50/30' : 'border-slate-200 bg-slate-50/30 hover:border-violet-200'
                      }`}
                    >
                      <input 
                        type="file" 
                        ref={fileInputGenRef} 
                        onChange={(e) => e.target.files?.[0] && handleGenFileChange(e.target.files[0])} 
                        className="hidden" 
                        accept="image/*"
                      />
                      {sourceImageBase64 ? (
                        <div className="space-y-2">
                          <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                          <span className="text-xs font-bold text-slate-800 block truncate">{sourceImageName}</span>
                          <span className="text-[10px] text-slate-400 block">Click to replace source canvas</span>
                        </div>
                      ) : (
                        <div className="space-y-1.5 text-slate-450">
                          <Upload className="w-5 h-5 mx-auto" />
                          <p className="text-xs font-medium leading-relaxed">{t.dragDropPic}</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Quality Preset (1K, 2K, 4K) Option */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">{t.resolutionLabel}</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['1K', '2K', '4K'] as const).map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setImageSize(sz)}
                      className={`py-2 px-1 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        imageSize === sz 
                          ? 'bg-violet-600 text-white border-violet-600 shadow-sm' 
                          : 'border-slate-250 bg-white hover:border-violet-200 text-slate-700'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio choice */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">{t.aspectLabel}</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {(['1:1', '16:9', '9:16', '4:3', '3:4'] as const).map((asp) => (
                    <button
                      key={asp}
                      onClick={() => setAspectRatio(asp)}
                      className={`py-1.5 px-0.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        aspectRatio === asp 
                          ? 'bg-violet-100 text-violet-700 border-violet-300 font-extrabold' 
                          : 'border-slate-200 bg-white text-slate-600 hover:border-violet-200'
                      }`}
                    >
                      {asp}
                    </button>
                  ))}
                </div>
              </div>

              {/* Prompts Input Area */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">{t.promptLabel}</label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={editMode ? t.editPromptPlaceholder : t.promptPlaceholder}
                  rows={4}
                  className="w-full px-3.5 py-3 border border-slate-200 hover:border-slate-350 bg-slate-50/40 rounded-2xl text-xs outline-none focus:bg-white focus:ring-1 focus:ring-violet-400 placeholder-slate-400 leading-relaxed font-sans"
                />
              </div>

              <button
                onClick={executeImageGeneration}
                disabled={!prompt.trim() || (editMode && !sourceImageBase64) || generationLoading}
                className="w-full py-4.5 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 disabled:cursor-not-allowed text-white font-extrabold rounded-2xl shadow-lg shadow-violet-100/50 transition-all flex items-center justify-center gap-2 uppercase tracking-wide text-xs cursor-pointer focus:outline-none"
              >
                {generationLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isRtl ? "جاري البناء الفني للرسالة..." : "Synthesizing Canvas pixels..."}
                  </>
                ) : (
                  editMode ? (
                    <><Plus className="w-4 h-4" /> {t.applyEditBtn}</>
                  ) : (
                    <><Sparkles className="w-4 h-4" /> {t.generateBtn}</>
                  )
                )}
              </button>
            </div>

            {/* Results Grid (right side 7 cols) */}
            <div className="lg:col-span-7 space-y-6 flex flex-col">
              {/* Output Canvas Card */}
              <div className="bg-white border border-violet-100 rounded-3xl p-6 flex-1 flex flex-col min-h-[460px] relative text-left">
                <div className="flex items-center justify-between pb-3.5 border-b border-violet-100/50 mb-4 select-none">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-violet-550" />
                    <span className="font-extrabold text-slate-850 text-sm uppercase tracking-wider">{t.visualResult}</span>
                  </div>
                  {outputImageUrl && (
                    <a 
                      href={outputImageUrl} 
                      download="lola_creative_art.png"
                      className="p-2 bg-violet-50 hover:bg-violet-100 text-violet-600 rounded-xl transition-all border border-violet-100/70"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {/* Main viewport frame */}
                <div className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center p-4 relative overflow-hidden min-h-[300px]">
                  {generationLoading ? (
                    <div className="text-center space-y-4 max-w-sm">
                      <div className="relative inline-block">
                        <div className="w-16 h-16 rounded-full border-4 border-violet-100 border-t-violet-600 animate-spin"></div>
                        <Sparkles className="w-5 h-5 text-violet-550 absolute inset-0 m-auto animate-pulse" />
                      </div>
                      <div className="space-y-1.5 text-left bg-slate-100/60 p-4 border border-slate-200/50 rounded-2xl">
                        <span className="text-[11px] font-bold text-violet-700 block uppercase tracking-wide">Inference pipeline status:</span>
                        {generationSteps.slice(-1).map((stp, i) => (
                          <p key={i} className="text-xs text-slate-600 font-sans tracking-wide leading-relaxed">&bull; {stp}</p>
                        ))}
                      </div>
                    </div>
                  ) : errorNotice ? (
                    <div className="text-center p-6 space-y-3.5 max-w-sm">
                      <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
                      <div className="space-y-1 bg-red-50 p-4 border border-red-100 rounded-2xl">
                        <h5 className="font-bold text-red-800 text-xs">Synthesis Interrupted</h5>
                        <p className="text-xs text-red-750 leading-relaxed font-sans">{errorNotice}</p>
                      </div>
                    </div>
                  ) : outputImageUrl ? (
                    <div className="relative group max-w-full max-h-full">
                      <img
                        src={outputImageUrl}
                        alt="Creative Canvas Output"
                        className="max-h-[380px] max-w-full rounded-xl shadow-md border border-slate-200 object-contain transition-all duration-350"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="text-center max-w-xs space-y-3.5 p-6 text-slate-400">
                      <div className="w-12 h-12 rounded-full bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-400 mx-auto">
                        <Sparkles className="w-5 h-5 animate-pulse" />
                      </div>
                      <p className="text-xs font-medium leading-relaxed">{t.noImageYet}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="analysis-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* Left Upload and inputs area (5 cols) */}
            <div className="lg:col-span-5 bg-white border border-violet-100 rounded-3xl p-6.5 space-y-6 h-fit text-left">
              <div className="flex items-center gap-2 border-b border-violet-100/50 pb-3">
                <Layers className="w-4 h-4 text-violet-550" />
                <span className="font-bold text-slate-850 text-sm uppercase tracking-wide">Diagnostic Context</span>
              </div>

              {/* Upload drag drop frame */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDraggingAnal(true); }}
                onDragLeave={() => setIsDraggingAnal(false)}
                onDrop={(e) => { e.preventDefault(); setIsDraggingAnal(false); if(e.dataTransfer.files?.[0]) handleAnalFileChange(e.dataTransfer.files[0]); }}
                onClick={() => fileInputAnalRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all ${
                  isDraggingAnal ? 'border-violet-500 bg-violet-50/40' : 'border-slate-200 bg-slate-50/40 hover:border-violet-200'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputAnalRef} 
                  onChange={(e) => e.target.files?.[0] && handleAnalFileChange(e.target.files[0])} 
                  className="hidden" 
                  accept="image/*,video/*"
                />
                {mediaFileBase64 ? (
                  <div className="space-y-3">
                    <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto text-emerald-500">
                      {mediaFileType === 'video' ? <FileVideo className="w-6 h-6" /> : <ImageIcon className="w-6 h-6" />}
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-extrabold text-slate-800 block text-center truncate px-4">{mediaFileName}</span>
                      <span className="text-[10px] text-slate-400 block uppercase tracking-wider">{mediaMimeType}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-slate-450">
                    <Upload className="w-6 h-6 mx-auto animate-bounce text-violet-400" />
                    <p className="text-xs font-semibold leading-relaxed max-w-xs mx-auto">{t.analysisUploadLabel}</p>
                    <span className="text-[10px] text-slate-450 block font-normal">Supports Photo formats and Video files (e.g. mp4, webm)</span>
                  </div>
                )}
              </div>

              {/* Uploaded inline file overview */}
              {mediaFileBase64 && mediaFileType === 'image' && (
                <div className="p-3 bg-violet-50/30 border border-violet-100 rounded-2xl flex items-center justify-center overflow-hidden h-40">
                  <img src={`data:${mediaMimeType};base64,${mediaFileBase64}`} className="max-h-full max-w-full rounded-xl object-contain" alt="Preview Analysis" />
                </div>
              )}

              {/* Analysis Instruction input */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">{t.analysisPromptLabel}</label>
                <textarea
                  value={analysisPrompt}
                  onChange={(e) => setAnalysisPrompt(e.target.value)}
                  placeholder={t.analysisPromptPlaceholder}
                  rows={4}
                  className="w-full px-3.5 py-3 border border-slate-200 hover:border-slate-350 bg-slate-50/40 rounded-2xl text-xs outline-none focus:bg-white focus:ring-1 focus:ring-violet-400 placeholder-slate-400 font-sans"
                />
              </div>

              <button
                onClick={executeMediaAnalysis}
                disabled={!mediaFileBase64 || analysisLoading}
                className="w-full py-4.5 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 disabled:cursor-not-allowed text-white font-extrabold rounded-2xl shadow-lg shadow-violet-100/50 transition-all flex items-center justify-center gap-2 uppercase tracking-wide text-xs cursor-pointer focus:outline-none"
              >
                {analysisLoading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> {isRtl ? "تحليل جاري..." : "Diagnosing bytes..."}</>
                ) : (
                  <><Play className="w-4 h-4" /> {t.btnAnalyze}</>
                )}
              </button>
            </div>

            {/* Analysis Results View Card (7 cols) */}
            <div className="lg:col-span-7 bg-white border border-violet-100 rounded-3xl p-6.5 h-full flex flex-col min-h-[460px] text-left">
              <div className="flex items-center gap-2 pb-3.5 border-b border-violet-100/50 mb-4 select-none">
                <Eye className="w-4 h-4 text-violet-550" />
                <span className="font-extrabold text-slate-850 text-sm uppercase tracking-wider">{t.analysisResultLabel}</span>
              </div>

              {/* Analysis contents viewport */}
              <div className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl p-5 overflow-y-auto leading-relaxed text-sm text-slate-755 font-sans min-h-[320px]">
                {analysisLoading ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
                    <p className="text-xs text-slate-450 leading-relaxed max-w-sm">{t.analysisLoadingText}</p>
                  </div>
                ) : analysisResult ? (
                  <div className="space-y-4 prose prose-violet max-w-none">
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full w-fit border border-emerald-150">
                      <CheckCircle2 className="w-3 h-3" /> Diagnostics Complete
                    </div>
                    <p className="whitespace-pre-line text-xs md:text-sm text-slate-700 font-sans tracking-wide leading-relaxed leading-[1.75]">{analysisResult}</p>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 space-y-3.5 p-6">
                    <Layers className="w-8 h-8 opacity-40 text-violet-400" />
                    <p className="text-xs font-semibold">Vision context loader empty.</p>
                    <p className="text-[11px] text-slate-400 max-w-xs leading-relaxed">
                      Upload any screenshot, code snippet, full image, or standard raw video file. Click analyze to leverage Gemini Pro's media understanding engine!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

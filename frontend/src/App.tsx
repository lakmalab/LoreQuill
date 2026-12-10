import React, { useState, useEffect } from 'react';
import { Book, Users, Map, MessageSquare, Settings, Edit3, Plus, Loader2 } from 'lucide-react';
import { fetchNovels, createNovel, fetchVolumes, fetchChapters, fetchCharacters, fetchPlotThreads, generateChapter } from './services/api';

function App() {
  const [novels, setNovels] = useState([]);
  const [selectedNovel, setSelectedNovel] = useState(null);
  const [volumes, setVolumes] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [characters, setCharacters] = useState([]);
  const [plotThreads, setPlotThreads] = useState([]);
  const [content, setContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState('characters');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNovels();
  }, []);

  useEffect(() => {
    if (selectedNovel) {
      loadNovelData(selectedNovel.id);
    }
  }, [selectedNovel]);

  const loadNovels = async () => {
    try {
      const data = await fetchNovels();
      setNovels(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadNovelData = async (novelId) => {
    try {
      const [v, c, chars, threads] = await Promise.all([
        fetchVolumes(novelId),
        fetchChapters(novelId),
        fetchCharacters(novelId),
        fetchPlotThreads(novelId)
      ]);
      setVolumes(v);
      setChapters(c);
      setCharacters(chars);
      setPlotThreads(threads);
      
      // Default to the first chapter if it exists
      if (c.length > 0) {
        setContent(c[0].content || "");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await generateChapter({
        novel_id: selectedNovel.id,
        chapter_number: 1, // For now hardcoded to 1, will improve later
        outline: "The protagonist enters the dark forest and meets an ancient tree.",
        provider_config: {
          provider: "lm_studio",
          base_url: "http://localhost:1235/v1",
          api_key: "lm-studio",
          model: "local-model"
        }
      });
      setContent(res.content);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Failed to generate content.");
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading) return <div className="h-screen w-full flex items-center justify-center bg-slate-950">Loading...</div>;

  return (
    <div className="flex h-screen w-full bg-slate-900 text-slate-100 overflow-hidden">
      {/* Left Sidebar: Navigation */}
      <div className="w-64 border-r border-slate-800 flex flex-col bg-slate-950">
        <div className="p-4 border-b border-slate-800 flex items-center gap-2">
          <Book className="text-blue-500" />
          <h1 className="font-bold text-xl tracking-tight">LoreQuill</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Novels</h2>
              <button onClick={() => {
                const t = prompt("Novel Title:");
                if(t) createNovel({title: t, description: "New novel"}).then(res => {
                  setNovels([...novels, res]);
                  setSelectedNovel(res);
                });
              }} className="p-1 bg-slate-800 rounded hover:bg-slate-700">
                <Plus size={14} />
              </button>
            </div>
            <ul className="space-y-2">
              {novels.map(n => (
                <li 
                  key={n.id}
                  onClick={() => setSelectedNovel(n)}
                  className={`px-2 py-1 rounded cursor-pointer transition ${selectedNovel?.id === n.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                  {n.title}
                </li>
              ))}
            </ul>
          </div>
          {selectedNovel && (
            <div className="mb-6">
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Volumes</h2>
              <ul className="space-y-2">
                {volumes.map(v => (
                  <li key={v.id} className="px-2 py-1 hover:bg-slate-800 rounded cursor-pointer text-slate-400">
                    {v.title}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="p-4 border-t border-slate-800">
          <button className="flex items-center gap-2 w-full px-3 py-2 hover:bg-slate-800 rounded text-sm">
            <Settings size={16} /> Settings
          </button>
        </div>
      </div>

      {/* Center Pane: Editor */}
      <div className="flex-1 flex flex-col bg-slate-900">
        {selectedNovel ? (
          <>
            <header className="h-12 border-b border-slate-800 flex items-center px-6 justify-between">
              <div className="flex items-center gap-4">
                <span className="font-medium">{selectedNovel.title}</span>
                <span className="text-xs text-slate-500">Word count: {content.split(/\s+/).filter(x => x).length}</span>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-xs font-bold disabled:bg-slate-700"
                >
                  {isGenerating ? <Loader2 className="animate-spin" size={14} /> : "Continue Writing"}
                </button>
                <button className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs">Save</button>
              </div>
            </header>
            <textarea 
              className="flex-1 p-8 bg-transparent outline-none resize-none font-serif leading-relaxed text-lg"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Start your story here..."
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500">
            Select a novel from the sidebar to start writing.
          </div>
        )}
      </div>

      {/* Right Sidebar: Live Story Bible */}
      <div className="w-80 border-l border-slate-800 bg-slate-950 flex flex-col">
        {selectedNovel ? (
          <>
            <div className="flex border-b border-slate-800">
              <button 
                onClick={() => setActiveTab('characters')}
                className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 ${activeTab === 'characters' ? 'border-b-2 border-blue-500' : ''}`}
              >
                <Users size={14} /> Characters
              </button>
              <button 
                onClick={() => setActiveTab('lore')}
                className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 ${activeTab === 'lore' ? 'border-b-2 border-blue-500' : ''}`}
              >
                <Map size={14} /> Lore
              </button>
              <button 
                onClick={() => setActiveTab('plot')}
                className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 ${activeTab === 'plot' ? 'border-b-2 border-blue-500' : ''}`}
              >
                <MessageSquare size={14} /> Plot
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {activeTab === 'characters' && (
                <div className="space-y-4">
                  {characters.map(c => (
                    <div key={c.id} className="bg-slate-900 p-3 rounded border border-slate-800">
                      <h3 className="font-bold mb-1">{c.name}</h3>
                      <p className="text-xs text-slate-400">{c.current_status || "No status set."}</p>
                    </div>
                  ))}
                </div>
              )}
              {activeTab === 'lore' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 italic">No lore entries found yet.</p>
                </div>
              )}
              {activeTab === 'plot' && (
                <div className="space-y-4">
                  {plotThreads.map(t => (
                    <div key={t.id} className="bg-slate-900 p-3 rounded border border-slate-800">
                      <div className="flex justify-between">
                        <h3 className="font-bold text-sm">{t.description.split('.')[0]}</h3>
                        <span className="text-xs text-blue-400">{t.status}</span>
                      </div>
                      <p className="text-xs text-slate-400">{t.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500">
            Select a novel to see the story bible.
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  GitBranch,
  Globe2,
  Library,
  Loader2,
  Plus,
  Save,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  fetchNovels,
  createNovel,
  fetchVolumes,
  fetchChapters,
  fetchCharacters,
  fetchPlotThreads,
  generateChapter,
  saveChapter,
  Novel,
} from "./services/api";
import { Badge, Button, Card, Dialog, Input, Textarea, cn } from "./components/ui";

type StoryTab = "characters" | "lore" | "plot";

function App() {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [selectedNovel, setSelectedNovel] = useState<Novel | null>(null);
  const [volumes, setVolumes] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [characters, setCharacters] = useState<any[]>([]);
  const [plotThreads, setPlotThreads] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [outline, setOutline] = useState("The protagonist enters the dark forest and meets an ancient tree.");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<StoryTab>("characters");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [plotType, setPlotType] = useState("Original");
  const [sourceWork, setSourceWork] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadNovels();
  }, []);

  useEffect(() => {
    if (selectedNovel) loadNovelData(selectedNovel.id);
  }, [selectedNovel]);

  const loadNovels = async () => {
    try {
      setNovels(await fetchNovels());
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadNovelData = async (novelId: number) => {
    try {
      const [nextVolumes, nextChapters, nextCharacters, nextThreads] = await Promise.all([
        fetchVolumes(novelId),
        fetchChapters(novelId),
        fetchCharacters(novelId),
        fetchPlotThreads(novelId),
      ]);
      setVolumes(nextVolumes);
      setChapters(nextChapters);
      setCharacters(nextCharacters);
      setPlotThreads(nextThreads);
      setContent(nextChapters[0]?.content || "");
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreate = async () => {
    if (!title.trim()) return;
    setCreating(true);
    try {
      const referenceList = sourceWork.trim()
        ? [sourceWork.trim()]
        : [];
      const novel = await createNovel({
        title: title.trim(),
        description: description.trim() || "A new LoreQuill story.",
        plot_type: plotType,
        references: referenceList,
        world_bible: {},
      });
      setNovels((current) => [...current, novel]);
      setSelectedNovel(novel);
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      setPlotType("Original");
      setSourceWork("");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to create novel.");
    } finally {
      setCreating(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedNovel) return;
    setIsGenerating(true);
    try {
      const res = await generateChapter({
        novel_id: selectedNovel.id,
        chapter_number: chapters.length + 1,
        outline,
        provider_config: {
          provider: "lm_studio",
          base_url: "http://127.0.0.1:1235/v1",
          api_key: "lm-studio",
          model: "local-model",
        },
      });
      setContent(res.content);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to generate content.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!selectedNovel) return;
    if (!volumes.length) {
      alert("Create a volume before saving chapters.");
      return;
    }
    setIsSaving(true);
    try {
      await saveChapter({
        novel_id: selectedNovel.id,
        volume_id: volumes[0].id,
        chapter_number: chapters.length + 1,
        title: `Chapter ${chapters.length + 1}`,
        content,
        summary: "",
      });
      await loadNovelData(selectedNovel.id);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to save chapter.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#080b12] text-slate-400">
        <Loader2 className="mr-2 animate-spin" size={18} /> Loading LoreQuill
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#080b12] text-slate-100">
      <aside className="flex w-[248px] shrink-0 flex-col border-r border-slate-800/80 bg-[#0b0e16]">
        <div className="flex h-16 items-center gap-3 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-[0_8px_30px_rgba(124,58,237,.28)]">
            <BookOpen size={18} />
          </div>
          <div>
            <div className="font-semibold tracking-tight">LoreQuill</div>
            <div className="text-[11px] text-slate-500">AI writing studio</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Library</span>
            <Button size="icon" variant="ghost" onClick={() => setCreateOpen(true)} aria-label="Create novel">
              <Plus size={16} />
            </Button>
          </div>
          <div className="space-y-1">
            {novels.map((novel) => (
              <button
                key={novel.id}
                onClick={() => setSelectedNovel(novel)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition",
                  selectedNovel?.id === novel.id
                    ? "bg-slate-800/80 text-white"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                )}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-800 text-violet-400">
                  <Library size={14} />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-medium">{novel.title}</div>
                  <div className="truncate text-[11px] text-slate-500">{novel.plot_type || "Novel"}</div>
                </div>
              </button>
            ))}
          </div>
          {novels.length === 0 && (
            <button
              onClick={() => setCreateOpen(true)}
              className="mt-3 w-full rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-500 hover:border-violet-500/60 hover:text-slate-300"
            >
              <Plus className="mx-auto mb-2" size={18} />
              Create your first novel
            </button>
          )}
        </div>

        <div className="border-t border-slate-800/80 p-3">
          <Button variant="ghost" className="w-full justify-start">
            <Settings size={16} /> Settings
          </Button>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        {selectedNovel ? (
          <>
            <header className="flex h-16 items-center justify-between border-b border-slate-800/80 px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="truncate font-semibold">{selectedNovel.title}</div>
                <Badge>{selectedNovel.plot_type || "Novel"}</Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="mr-2 hidden text-xs text-slate-500 md:block">
                  {content.trim() ? content.trim().split(/\s+/).length : 0} words
                </span>
                <Button variant="secondary" size="sm" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                  Save
                </Button>
                <Button size="sm" onClick={handleGenerate} disabled={isGenerating}>
                  {isGenerating ? <Loader2 className="animate-spin" size={14} /> : <Sparkles size={14} />}
                  Continue writing
                </Button>
              </div>
            </header>

            <div className="flex flex-1 min-h-0">
              <div className="flex min-w-0 flex-1 flex-col bg-[#0d111b]">
                <div className="border-b border-slate-800/60 p-3">
                  <div className="mx-auto flex max-w-4xl items-center gap-2">
                    <span className="whitespace-nowrap text-xs font-medium text-slate-500">Chapter outline</span>
                    <Input
                      value={outline}
                      onChange={(event) => setOutline(event.target.value)}
                      className="h-9"
                      placeholder="Describe what should happen next..."
                    />
                  </div>
                </div>
                <Textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  className="mx-auto flex-1 max-w-4xl border-0 bg-transparent px-12 py-9 text-[17px] leading-8 text-slate-200 focus:ring-0"
                  placeholder="Begin your story..."
                />
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <div className="max-w-md text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-violet-400">
                <BookOpen size={24} />
              </div>
              <h2 className="text-xl font-semibold">Create a story to begin</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Set up your novel, world, and references before LoreQuill starts writing.
              </p>
              <Button className="mt-5" onClick={() => setCreateOpen(true)}>
                <Plus size={16} /> New novel
              </Button>
            </div>
          </div>
        )}
      </main>

      {selectedNovel && (
        <aside className="flex w-[300px] shrink-0 flex-col border-l border-slate-800/80 bg-[#0b0e16]">
          <div className="grid h-16 grid-cols-3 border-b border-slate-800/80">
            {([
              ["characters", Users, "Characters"],
              ["lore", Globe2, "Lore"],
              ["plot", GitBranch, "Plot"],
            ] as const).map(([tab, Icon, label]) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition",
                  activeTab === tab
                    ? "border-b-2 border-violet-500 text-violet-300"
                    : "text-slate-500 hover:text-slate-300"
                )}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "characters" &&
              (characters.length ? (
                <div className="space-y-3">
                  {characters.map((character) => (
                    <Card key={character.id} className="p-3">
                      <div className="mb-1 font-medium">{character.name}</div>
                      <p className="text-xs leading-5 text-slate-500">{character.current_status || "No status set."}</p>
                    </Card>
                  ))}
                </div>
              ) : (
                <EmptyBible icon={<Users size={18} />} title="No characters yet" />
              ))}
            {activeTab === "lore" && (
              <EmptyBible icon={<Globe2 size={18} />} title="World bible is ready" detail="Add lore entries as your story develops." />
            )}
            {activeTab === "plot" &&
              (plotThreads.length ? (
                <div className="space-y-3">
                  {plotThreads.map((thread) => (
                    <Card key={thread.id} className="p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="text-sm font-medium">Plot thread</div>
                        <Badge>{thread.status}</Badge>
                      </div>
                      <p className="text-xs leading-5 text-slate-500">{thread.description}</p>
                    </Card>
                  ))}
                </div>
              ) : (
                <EmptyBible icon={<GitBranch size={18} />} title="No active threads" />
              ))}
          </div>
        </aside>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}>
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold">Create a new novel</h2>
            <p className="mt-1 text-sm text-slate-500">Give LoreQuill the direction and source material it needs.</p>
          </div>
          <Button size="icon" variant="ghost" onClick={() => setCreateOpen(false)}>
            <X size={16} />
          </Button>
        </div>
        <div className="space-y-5 px-6 py-6">
          <div>
            <label className="mb-2 block text-sm font-medium">Novel name</label>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="The Ash Crown" autoFocus />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Premise</label>
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              placeholder="Describe the central conflict, protagonist, and tone..."
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Plot type</label>
            <div className="grid grid-cols-3 gap-2">
              {["Original", "Fanfic", "Alternate Universe"].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPlotType(type)}
                  className={cn(
                    "rounded-lg border px-3 py-3 text-sm transition",
                    plotType === type
                      ? "border-violet-500 bg-violet-500/10 text-violet-300"
                      : "border-slate-700 bg-slate-950/40 text-slate-400 hover:border-slate-600"
                  )}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
          {(plotType === "Fanfic" || plotType === "Alternate Universe") && (
            <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-violet-300">
                <Globe2 size={15} /> Source work
              </div>
              <Input
                value={sourceWork}
                onChange={(event) => setSourceWork(event.target.value)}
                placeholder="e.g. Harry Potter, The Witcher, Star Wars"
              />
              <p className="mt-2 text-xs leading-5 text-slate-500">
                LoreQuill will search for the work and use verified canon details while writing.
              </p>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-800 px-6 py-4">
          <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} disabled={!title.trim() || creating}>
            {creating ? <Loader2 className="animate-spin" size={15} /> : <Sparkles size={15} />}
            Create novel
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function EmptyBible({ icon, title, detail }: { icon: React.ReactNode; title: string; detail?: string }) {
  return (
    <div className="mt-16 text-center text-slate-500">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900">
        {icon}
      </div>
      <div className="text-sm font-medium text-slate-400">{title}</div>
      {detail && <p className="mt-1 text-xs leading-5">{detail}</p>}
    </div>
  );
}

export default App;

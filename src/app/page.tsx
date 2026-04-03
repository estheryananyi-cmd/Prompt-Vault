"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  Upload,
  Folder as FolderIcon,
  Plus,
  Copy,
  Check,
  Archive,
  X,
  Image as ImageIcon,
  Sparkles,
  Palette,
  Trash2,
  Edit3,
} from "lucide-react";
import { PromptCard, Category, ColorPalette } from "@/types";

const STORAGE_KEY_CARDS = "prompt-vault-cards";
const STORAGE_KEY_CATEGORIES = "prompt-vault-categories";

export default function Home() {
  const [cards, setCards] = useState<PromptCard[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiInstruction, setAiInstruction] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    visible: boolean;
  }>({ message: "", visible: false });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modal state
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Card renaming state
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  // Load from LocalStorage on mount
  useEffect(() => {
    const savedCards = localStorage.getItem(STORAGE_KEY_CARDS);
    const savedCategories = localStorage.getItem(STORAGE_KEY_CATEGORIES);
    if (savedCards) {
      try {
        setCards(JSON.parse(savedCards));
      } catch (e) {
        console.error("Failed to parse saved cards", e);
      }
    }
    if (savedCategories) {
      try {
        setCategories(JSON.parse(savedCategories));
      } catch (e) {
        console.error("Failed to parse saved categories", e);
      }
    }
  }, []);

  // Save to LocalStorage whenever data changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CARDS, JSON.stringify(cards));
  }, [cards]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  const showToast = useCallback((message: string) => {
    setToast({ message, visible: true });
    setTimeout(() => {
      setToast({ message: "", visible: false });
    }, 2000);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const analyzeImage = async (file: File) => {
    setIsAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      if (aiInstruction.trim()) {
        formData.append("instruction", aiInstruction.trim());
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to analyze image");
      }

      const data = await response.json();

      // Create image URL
      const imageUrl = URL.createObjectURL(file);

      const newCard: PromptCard = {
        id: Date.now().toString(),
        imageUrl,
        prompt: data.prompt,
        colors: data.colors,
        categoryId: null,
        createdAt: Date.now(),
      };

      setCards((prev) => [newCard, ...prev]);
      showToast("Prompt extracted successfully!");
    } catch (error) {
      console.error("Error analyzing image:", error);
      showToast("Failed to analyze image. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files).filter((file) =>
        file.type.startsWith("image/")
      );

      for (const file of files) {
        await analyzeImage(file);
      }
    },
    []
  );

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((file) =>
      file.type.startsWith("image/")
    );

    for (const file of files) {
      await analyzeImage(file);
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast("Copied to clipboard!");
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      showToast("Failed to copy");
    }
  };

  const createFolder = () => {
    if (newFolderName.trim()) {
      const newCategory: Category = {
        id: Date.now().toString(),
        name: newFolderName.trim(),
        createdAt: Date.now(),
      };
      setCategories((prev) => [...prev, newCategory]);
      setNewFolderName("");
      setShowNewFolderInput(false);
      showToast("Folder created!");
    }
  };

  const archiveCard = (cardId: string, categoryId: string) => {
    setCards((prev) =>
      prev.map((card) =>
        card.id === cardId ? { ...card, categoryId } : card
      )
    );
    showToast("Card archived!");
  };

  const removeFromFolder = (cardId: string) => {
    setCards((prev) =>
      prev.map((card) =>
        card.id === cardId ? { ...card, categoryId: null } : card
      )
    );
    showToast("Removed from folder");
  };

  const deleteCard = (cardId: string) => {
    setCards((prev) => prev.filter((card) => card.id !== cardId));
    showToast("Card deleted");
  };

  const deleteCategory = (categoryId: string) => {
    setCategories((prev) => prev.filter((cat) => cat.id !== categoryId));
    setCards((prev) =>
      prev.map((card) =>
        card.categoryId === categoryId ? { ...card, categoryId: null } : card
      )
    );
    if (selectedCategory === categoryId) {
      setSelectedCategory(null);
    }
    showToast("Folder deleted");
  };

  // Card renaming functions
  const startEditingName = (card: PromptCard) => {
    setEditingCardId(card.id);
    setEditingName(card.name || "");
  };

  const saveCardName = (cardId: string) => {
    if (editingName.trim()) {
      setCards((prev) =>
        prev.map((card) =>
          card.id === cardId ? { ...card, name: editingName.trim() } : card
        )
      );
      showToast("Card renamed!");
    }
    setEditingCardId(null);
    setEditingName("");
  };

  const cancelEditingName = () => {
    setEditingCardId(null);
    setEditingName("");
  };

  // Modal functions
  const openCardDetail = (cardId: string) => {
    setSelectedCardId(cardId);
    document.body.classList.add("modal-open");
  };

  const closeCardDetail = () => {
    setSelectedCardId(null);
    document.body.classList.remove("modal-open");
  };

  // ESC key to close modal
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCardDetail();
    };
    if (selectedCardId) {
      window.addEventListener("keydown", handleEsc);
      return () => window.removeEventListener("keydown", handleEsc);
    }
  }, [selectedCardId]);

  const getCardDisplayName = (card: PromptCard) => {
    if (card.name) return card.name;
    return `Prompt #${card.id.slice(-4)}`;
  };

  const filteredCards = selectedCategory
    ? cards.filter((card) => card.categoryId === selectedCategory)
    : cards; // All Cards shows all cards regardless of category

  const totalCardsCount = cards.length;
  const uncategorizedCount = cards.filter((card) => card.categoryId === null).length;

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-72 glass-strong flex flex-col fixed h-full z-10">
        <div className="p-6 border-b border-white/40">
          <h1 className="text-2xl font-bold gradient-text flex items-center gap-2">
            <Sparkles className="w-6 h-6" />
            Prompt Vault
          </h1>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <div className="space-y-1">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`folder-item w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                selectedCategory === null ? "active" : ""
              }`}
            >
              <ImageIcon className="w-5 h-5 text-gray-400" />
              <span className="flex-1 font-medium">All Cards</span>
              <span className="text-sm text-gray-400">{cards.length}</span>
            </button>

            {categories.map((category) => {
              const count = cards.filter(
                (card) => card.categoryId === category.id
              ).length;
              return (
                <div
                  key={category.id}
                  className={`folder-item flex items-center gap-2 px-4 py-3 ${
                    selectedCategory === category.id ? "active" : ""
                  }`}
                >
                  <button
                    onClick={() => setSelectedCategory(category.id)}
                    className="flex-1 flex items-center gap-3 text-left"
                  >
                    <FolderIcon className="w-5 h-5 text-purple-400" />
                    <span className="font-medium truncate">{category.name}</span>
                    <span className="text-sm text-gray-400">{count}</span>
                  </button>
                  <button
                    onClick={() => deleteCategory(category.id)}
                    className="opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add Folder Button */}
          {showNewFolderInput ? (
            <div className="mt-4 px-4">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") createFolder();
                  if (e.key === "Escape") setShowNewFolderInput(false);
                }}
                placeholder="Folder name..."
                className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white/80 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm"
                autoFocus
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={createFolder}
                  className="flex-1 bg-purple-500 text-white py-1.5 rounded-lg text-sm hover:bg-purple-600 transition-colors"
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNewFolderInput(false)}
                  className="flex-1 bg-gray-200 text-gray-700 py-1.5 rounded-lg text-sm hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowNewFolderInput(true)}
              className="mt-4 w-full flex items-center gap-2 px-4 py-3 text-purple-600 hover:bg-purple-50/50 rounded-xl transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span className="font-medium">New Folder</span>
            </button>
          )}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-72 p-8">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-800">
            {selectedCategory
              ? categories.find((c) => c.id === selectedCategory)?.name
              : "Upload Images"}
          </h2>
          <p className="text-gray-500 mt-1">
            {selectedCategory
              ? "Archived prompts in this folder"
              : "Drag and drop images to extract prompts"}
          </p>
        </div>

        {/* AI Instruction Input */}
        {!selectedCategory && (
          <div className="mb-6">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-500 mb-2 ml-1">
              <Sparkles className="w-4 h-4 text-purple-400" />
              AI Instruction (Optional)
            </label>
            <div className="relative">
              <input
                type="text"
                value={aiInstruction}
                onChange={(e) => setAiInstruction(e.target.value)}
                placeholder="e.g., Make it cyberpunk style with ultra high saturation..."
                className="w-full px-5 py-4 bg-white/60 backdrop-blur-xl border border-white/80 rounded-2xl text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-300/50 focus:bg-white/80 transition-all shadow-sm hover:shadow-md"
              />
              {aiInstruction && (
                <button
                  onClick={() => setAiInstruction("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100/50 rounded-full transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-2 ml-1">
              Add custom instructions to guide AI generation style
            </p>
          </div>
        )}

        {/* Drop Zone - Only show when not in a category */}
        {!selectedCategory && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`drop-zone cursor-pointer mb-8 p-12 text-center ${
              isDragging ? "dragging" : ""
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center shadow-lg">
                <Upload className="w-8 h-8 text-white" />
              </div>
              <div>
                <p className="text-lg font-medium text-gray-700">
                  {isDragging ? "Drop images here" : "Drag & drop images here"}
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  or click to browse files
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Analyzing Indicator */}
        {isAnalyzing && (
          <div className="glass-card p-8 mb-8 text-center animate-fade-in">
            <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-500 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600 font-medium">
              Analyzing image with Kimi AI...
            </p>
            <p className="text-sm text-gray-400 mt-1">
              Extracting design prompt & colors
            </p>
          </div>
        )}

        {/* Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCards.map((card, index) => (
            <div
              key={card.id}
              onClick={() => openCardDetail(card.id)}
              className="glass-card overflow-hidden animate-fade-in group cursor-pointer"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Image */}
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={card.imageUrl}
                  alt="Uploaded"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                {/* Archive Button */}
                {!card.categoryId && categories.length > 0 && (
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="relative">
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            archiveCard(card.id, e.target.value);
                            e.target.value = "";
                          }
                        }}
                        className="appearance-none bg-white/90 backdrop-blur-sm text-sm font-medium text-gray-700 px-4 py-2 pr-10 rounded-xl border-0 shadow-lg cursor-pointer hover:bg-white transition-colors focus:ring-2 focus:ring-purple-400 focus:outline-none"
                        defaultValue=""
                        onClick={(e) => e.stopPropagation()}
                      >
                        <option value="" disabled>
                          Archive to...
                        </option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      <Archive className="w-4 h-4 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                )}

                {/* Remove from folder button */}
                {card.categoryId && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFromFolder(card.id);
                    }}
                    className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                    title="Remove from folder"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </button>
                )}

                {/* Delete button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteCard(card.id);
                  }}
                  className="absolute top-3 left-3 p-2 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 hover:text-red-500"
                  title="Delete card"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Content */}
              <div className="p-5">
                {/* Card Name - Editable */}
                <div className="mb-4">
                  {editingCardId === card.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveCardName(card.id);
                          if (e.key === "Escape") cancelEditingName();
                        }}
                        placeholder="Enter card name..."
                        className="flex-1 px-3 py-2 text-lg font-semibold bg-white/80 border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400"
                        autoFocus
                      />
                      <button
                        onClick={() => saveCardName(card.id)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <button
                        onClick={cancelEditingName}
                        className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 group/title">
                      <h3 className="text-lg font-bold text-gray-800 truncate flex-1">
                        {getCardDisplayName(card)}
                      </h3>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startEditingName(card);
                        }}
                        className="opacity-0 group-hover/title:opacity-100 p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all"
                        title="Rename card"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Prompt */}
                <div className="mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                    <Sparkles className="w-4 h-4" />
                    <span>Extracted Prompt</span>
                  </div>
                  <div className="text-sm text-gray-700 leading-relaxed line-clamp-3">
                    {card.prompt}
                  </div>
                  <p className="mt-2 text-xs text-gray-400">Click card to view details</p>
                </div>

                {/* Color Palette */}
                <div className="mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                    <Palette className="w-4 h-4" />
                    <span>Core Colors</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {card.colors.map((color, i) => (
                      <div
                        key={i}
                        className="group/color relative"
                        onClick={() => copyToClipboard(color.hex, `${card.id}-color-${i}`)}
                      >
                        <div
                          className="color-swatch cursor-pointer"
                          style={{ backgroundColor: color.hex }}
                        />
                        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover/color:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                          {copiedId === `${card.id}-color-${i}` ? "Copied!" : color.hex}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Copy Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    copyToClipboard(card.prompt, card.id);
                  }}
                  className={`copy-btn w-full py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${
                    copiedId === card.id
                      ? "bg-green-500 text-white"
                      : "bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:shadow-lg hover:shadow-purple-500/25"
                  }`}
                >
                  {copiedId === card.id ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Prompt
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredCards.length === 0 && !isAnalyzing && (
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
              {selectedCategory ? (
                <FolderIcon className="w-12 h-12 text-purple-300" />
              ) : (
                <ImageIcon className="w-12 h-12 text-purple-300" />
              )}
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              {selectedCategory ? "No cards in this folder" : "No cards yet"}
            </h3>
            <p className="text-gray-400">
              {selectedCategory
                ? "Archive some cards here to get started"
                : "Upload an image to extract design prompts"}
            </p>
          </div>
        )}
      </main>

      {/* Card Detail Modal */}
      {selectedCardId && (() => {
        const card = cards.find((c) => c.id === selectedCardId);
        if (!card) return null;
        return (
          <div className="modal-overlay" onClick={closeCardDetail}>
            <div
              className="modal-content"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <div className="flex-1 mr-4">
                  {editingCardId === card.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveCardName(card.id);
                          if (e.key === "Escape") cancelEditingName();
                        }}
                        placeholder="Enter card name..."
                        className="flex-1 px-4 py-2 text-xl font-semibold bg-white/80 border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400"
                        autoFocus
                      />
                      <button
                        onClick={() => saveCardName(card.id)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <button
                        onClick={cancelEditingName}
                        className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-bold text-gray-800">
                        {getCardDisplayName(card)}
                      </h2>
                      <button
                        onClick={() => startEditingName(card)}
                        className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all"
                        title="Rename card"
                      >
                        <Edit3 className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>
                <button
                  onClick={closeCardDetail}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Modal Two-Column Layout */}
              <div className="modal-body">
                {/* Left Column - Image & Colors */}
                <div className="modal-left-column">
                  {/* Image */}
                  <div className="modal-image-container">
                    <img
                      src={card.imageUrl}
                      alt={getCardDisplayName(card)}
                      className="modal-image"
                    />
                  </div>

                  {/* Colors */}
                  <div className="mt-4">
                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                      <Palette className="w-4 h-4" />
                      <span className="font-medium">Core Colors</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {card.colors.map((color, i) => (
                        <button
                          key={i}
                          onClick={() =>
                            copyToClipboard(color.hex, `${card.id}-modal-color-${i}`)
                          }
                          className="group flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <div
                            className="w-12 h-12 rounded-lg border-2 border-white shadow-md transition-transform group-hover:scale-110"
                            style={{ backgroundColor: color.hex }}
                          />
                          <span className="text-xs text-gray-500 font-mono">
                            {copiedId === `${card.id}-modal-color-${i}`
                              ? "Copied!"
                              : color.hex}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column - Prompt (Scrollable) */}
                <div className="modal-right-column">
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                    <Sparkles className="w-4 h-4" />
                    <span className="font-medium">Extracted Prompt</span>
                  </div>
                  <div className="modal-prompt-box">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {card.prompt}
                    </p>
                  </div>
                </div>
              </div>

              {/* Fixed Actions Bar */}
              <div className="modal-actions">
                <button
                  onClick={() => copyToClipboard(card.prompt, card.id)}
                  className={`flex-1 min-w-[140px] py-2.5 px-5 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${
                    copiedId === card.id
                      ? "bg-green-500 text-white"
                      : "bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:shadow-lg hover:shadow-purple-500/25"
                  }`}
                >
                  {copiedId === card.id ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Prompt
                    </>
                  )}
                </button>

                {!card.categoryId && categories.length > 0 && (
                  <div className="relative">
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          archiveCard(card.id, e.target.value);
                          e.target.value = "";
                        }
                      }}
                      className="appearance-none bg-white text-gray-700 px-5 py-2.5 pr-10 rounded-xl border border-gray-200 shadow-sm cursor-pointer hover:border-purple-300 hover:bg-purple-50/50 transition-all focus:ring-2 focus:ring-purple-400 focus:outline-none font-medium text-sm"
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Archive to...
                      </option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <Archive className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                )}

                {card.categoryId && (
                  <button
                    onClick={() => removeFromFolder(card.id)}
                    className="py-2.5 px-5 bg-white text-gray-700 border border-gray-200 rounded-xl shadow-sm hover:bg-gray-50 transition-all font-medium flex items-center gap-2 text-sm"
                  >
                    <X className="w-4 h-4" />
                    Remove
                  </button>
                )}

                <button
                  onClick={() => {
                    deleteCard(card.id);
                    closeCardDetail();
                  }}
                  className="py-2.5 px-5 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 transition-all font-medium flex items-center gap-2 text-sm"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Toast Notification */}
      {toast.visible && (
        <div className="toast flex items-center gap-2">
          <Check className="w-5 h-5 text-green-400" />
          {toast.message}
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Book } from './types.ts';
import BookTable from './components/BookList.tsx';
import BookFormModal from './components/BookFormModal.tsx';
import ConfirmDeleteModal from './components/ConfirmDeleteModal.tsx';
import { PlusIcon, MenuIcon, CloseIcon, BookIcon as EmptyIcon, ExportIcon, LogoutIcon, LoadingSpinner, InfoIcon, BookIcon as CatalogIcon, BookmarkIcon } from './components/icons.tsx';
import { GoogleGenAI } from '@google/genai';
import { auth, db } from './firebase.ts';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, query, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import LoginPage from './components/LoginPage.tsx';
import InfoPage from './components/InfoPage.tsx';

type SortOption = 'title' | 'author' | 'dateAdded-newest' | 'dateAdded-oldest' | 'rating' | 'copies' | 'price';
type ReadStatusFilter = 'all' | 'read' | 'unread';
type AppView = 'catalog' | 'info';
type ViewMode = 'catalog' | 'wishlist';

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author & Series' },
  { value: 'rating', label: 'Rating (High to Low)' },
  { value: 'copies', label: 'Copies (High to Low)' },
  { value: 'price', label: 'Price (High to Low)' },
  { value: 'dateAdded-newest', label: 'Newest First' },
  { value: 'dateAdded-oldest', label: 'Oldest First' },
];

const readStatusOptions: { value: ReadStatusFilter; label: string }[] = [
    { value: 'all', label: 'All Books' },
    { value: 'read', label: 'Read' },
    { value: 'unread', label: 'Unread' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBook: () => void;
  onExport: () => void;
  genres: string[];
  filterGenre: string;
  setFilterGenre: (genre: string) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  filterReadStatus: ReadStatusFilter;
  setFilterReadStatus: (status: ReadStatusFilter) => void;
  showFab: boolean;
  setShowFab: (show: boolean) => void;
  onLogout: () => void;
  onShowInfo: () => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, onAddBook, onExport, genres, filterGenre, setFilterGenre, sortBy, setSortBy, filterReadStatus, setFilterReadStatus, showFab, setShowFab, onLogout, onShowInfo, viewMode, setViewMode }) => {
  const sidebarContent = (
    <>
      <div className="flex items-center justify-between p-4 border-b border-slate-200">
        <h1 className="text-2xl font-serif font-bold tracking-tight text-slate-800">Reed-Cat</h1>
        <button onClick={onClose} className="lg:hidden p-1 text-slate-500 hover:text-slate-800" aria-label="Close menu">
          <CloseIcon />
        </button>
      </div>
      <div className="p-4 flex-grow overflow-y-auto">
        <div className="space-y-3">
            <button
            onClick={onAddBook}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-sky-700 text-white rounded-lg hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-50 focus:ring-sky-600 transition-colors text-lg font-semibold"
            >
            <PlusIcon />
            Add New Book
            </button>
            <button
            onClick={onExport}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-50 focus:ring-sky-600 transition-colors text-md font-semibold"
            >
            <ExportIcon />
            Export Catalog
            </button>
        </div>

        <nav className="mt-8 space-y-6">
           <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Library</h2>
            <div className="mt-2 space-y-1">
              <button
                onClick={() => setViewMode('catalog')}
                className={`w-full flex items-center gap-3 text-left px-3 py-2 text-sm rounded-md transition-colors ${viewMode === 'catalog' ? 'bg-sky-100 text-sky-800 font-semibold' : 'text-slate-600 hover:bg-slate-200'}`}
              >
                <CatalogIcon className="h-5 w-5" /> My Catalog
              </button>
              <button
                onClick={() => setViewMode('wishlist')}
                className={`w-full flex items-center gap-3 text-left px-3 py-2 text-sm rounded-md transition-colors ${viewMode === 'wishlist' ? 'bg-sky-100 text-sky-800 font-semibold' : 'text-slate-600 hover:bg-slate-200'}`}
              >
                <BookmarkIcon className="h-5 w-5" /> My Wishlist
              </button>
            </div>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Sort By</h2>
            <div className="mt-2 space-y-1">
              {sortOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setSortBy(option.value)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${sortBy === option.value ? 'bg-sky-100 text-sky-800 font-semibold' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
           <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Status</h2>
            <div className="mt-2 space-y-1">
              {readStatusOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setFilterReadStatus(option.value)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors capitalize ${filterReadStatus === option.value ? 'bg-sky-100 text-sky-800 font-semibold' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Genres</h2>
            <div className="mt-2 space-y-1 max-h-60 overflow-y-auto">
               {genres.length > 1 ? genres.map(genre => (
                <button
                  key={genre}
                  onClick={() => setFilterGenre(genre)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors capitalize truncate ${filterGenre === genre ? 'bg-sky-100 text-sky-800 font-semibold' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  {genre === 'all' ? 'All Genres' : genre}
                </button>
              )) : (
                <p className="px-3 py-2 text-sm text-slate-500">No genres yet.</p>
              )}
            </div>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Settings</h2>
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between px-3 py-2">
                <label htmlFor="fab-toggle" className="text-sm text-slate-600 select-none cursor-pointer">
                  Show 'Add' Button
                </label>
                <button
                  id="fab-toggle"
                  role="switch"
                  aria-checked={showFab}
                  onClick={() => setShowFab(!showFab)}
                  className={`${
                    showFab ? 'bg-sky-600' : 'bg-slate-300'
                  } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-slate-50`}
                >
                  <span
                    aria-hidden="true"
                    className={`${
                      showFab ? 'translate-x-5' : 'translate-x-0'
                    } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                  />
                </button>
              </div>
            </div>
          </div>
           <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Help &amp; Info</h2>
            <div className="mt-2 space-y-1">
               <button
                  onClick={onShowInfo}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors text-slate-600 hover:bg-slate-200"
                >
                  <InfoIcon />
                  About Reed-Cat
                </button>
            </div>
          </div>
           <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Account</h2>
            <div className="mt-2 space-y-1">
               <button
                  onClick={onLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors text-slate-600 hover:bg-slate-200"
                >
                  <LogoutIcon />
                  Logout
                </button>
            </div>
          </div>
        </nav>
      </div>
    </>
  );

  return (
    <>
      <aside className="fixed top-0 left-0 h-full w-64 bg-slate-50 border-r border-slate-200 z-40 flex-col flex-shrink-0 hidden lg:flex">
        {sidebarContent}
      </aside>
      
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-30 transition-opacity lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      ></div>
      <aside className={`fixed top-0 left-0 h-full w-64 bg-slate-50 z-40 flex flex-col flex-shrink-0 transition-transform transform lg:hidden ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {sidebarContent}
      </aside>
    </>
  );
};

const escapeCsvCell = (cell: string | number | boolean | undefined | null): string => {
    if (cell === null || cell === undefined) {
        return '';
    }
    const cellStr = String(cell);
    if (cellStr.includes('"') || cellStr.includes(',') || cellStr.includes('\n')) {
        return `"${cellStr.replace(/"/g, '""')}"`;
    }
    return cellStr;
};

const exportBooksToCsv = (books: Book[], filename: string): void => {
    const headers = [
        'Title',
        'Author',
        'Genre',
        'Rating',
        'Copies',
        'Price',
        'Status',
        'Date Added',
        'Cover Image URL',
        'Wishlist Item'
    ];

    const rows = books.map(book => {
        const title = book.isSeries && book.bookNumber ? `${book.title} (Book ${book.bookNumber})` : book.title;
        const rating = book.hasBeenRead && book.rating && book.rating > 0 ? book.rating : '';
        const price = `$${(book.price || 0).toFixed(2)}`;
        const status = book.hasBeenRead ? 'Read' : 'Unread';
        const dateAdded = new Date(book.dateAdded).toISOString().split('T')[0];
        const isWishlist = book.isOnWishlist ? 'Yes' : 'No';

        return [
            title,
            book.author,
            book.genre || '',
            rating,
            book.copies || 1,
            price,
            status,
            dateAdded,
            book.coverImage || '',
            isWishlist
        ].map(escapeCsvCell);
    });

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    
    // Add UTF-8 BOM for better compatibility with Excel
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    if (link.href) {
        URL.revokeObjectURL(link.href);
    }
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

const processGeneratedImage = (imageDataUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                return reject(new Error('Could not get canvas context'));
            }

            const maxWidth = 800;
            let { width, height } = img;
            
            if (width > maxWidth) {
                height = (maxWidth / width) * height;
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);

            resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = (err) => reject(new Error('Generated image could not be loaded for processing.'));
        // FIX: The variable was named `imageData` but the function parameter is `imageDataUrl`.
        img.src = imageDataUrl;
    });
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  // Sidebar & Filtering states
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('dateAdded-newest');
  const [filterGenre, setFilterGenre] = useState('all');
  const [filterReadStatus, setFilterReadStatus] = useState<ReadStatusFilter>('all');
  
  // View states
  const [viewMode, setViewMode] = useState<ViewMode>('catalog');
  const [appView, setAppView] = useState<AppView>('catalog');
  const [showFab, setShowFab] = useState(true);

  // Auth observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  // Firestore subscription for books
  useEffect(() => {
    if (currentUser) {
      setLoading(true);
      const booksCollection = collection(db, 'users', currentUser.uid, 'books');
      const q = query(booksCollection);
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const booksData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Book));
        setBooks(booksData);
        setLoading(false);
      }, (error) => {
        console.error("Error fetching books: ", error);
        setLoading(false);
      });
      return unsubscribe;
    } else {
      setBooks([]);
      setLoading(false);
    }
  }, [currentUser]);

  const handleAddBookClick = () => {
    setEditingBook(null);
    setIsModalOpen(true);
  };

  const handleEditBook = (book: Book) => {
    setEditingBook(book);
    setIsModalOpen(true);
  };

  const handleDeleteBook = (book: Book) => {
    setDeletingBook(book);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (deletingBook && currentUser) {
      try {
        await deleteDoc(doc(db, 'users', currentUser.uid, 'books', deletingBook.id));
      } catch (error) {
        console.error("Error deleting book:", error);
      } finally {
        setIsDeleteModalOpen(false);
        setDeletingBook(null);
      }
    }
  };

  const handleSaveBook = async (bookData: Omit<Book, 'id' | 'dateAdded'>) => {
    if (!currentUser) throw new Error("User not authenticated.");

    try {
      if (editingBook) {
        // Update existing book
        const bookRef = doc(db, 'users', currentUser.uid, 'books', editingBook.id);
        await updateDoc(bookRef, bookData);
      } else {
        // Add new book
        let finalBookData: Omit<Book, 'id'> = { ...bookData, dateAdded: new Date().toISOString() };
        
        // Generate cover image if one isn't provided
        if (!finalBookData.coverImage && finalBookData.title && process.env.API_KEY) {
          const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
          const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: `A simple, elegant book cover for a book titled "${finalBookData.title}" by ${finalBookData.author}. Genre: ${finalBookData.genre || 'any'}. Minimalist. No text on the cover.`,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg'
            }
          });
          const base64ImageBytes = response.generatedImages[0].image.imageBytes;
          const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;
          const processedUrl = await processGeneratedImage(imageUrl);
          finalBookData.coverImage = processedUrl;
        }

        const booksCollection = collection(db, 'users', currentUser.uid, 'books');
        await addDoc(booksCollection, finalBookData);
      }
    } catch (error) {
       console.error("Error saving book:", error);
       throw new Error("Failed to save book. It might be an issue with the AI service or database.");
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleExport = () => {
    exportBooksToCsv(sortedAndFilteredBooks, `reed-cat-export-${new Date().toISOString().split('T')[0]}.csv`);
  };

  const genres = useMemo(() => {
    const allGenres = books
      .map(b => b.genre)
      .filter((g): g is string => !!g && g.trim() !== '')
      .map(g => g.toLowerCase());
    return ['all', ...Array.from(new Set(allGenres)).sort()];
  }, [books]);

  const sortedAndFilteredBooks = useMemo(() => {
    return books
      .filter(book => {
        const viewFilter = viewMode === 'wishlist' ? book.isOnWishlist : !book.isOnWishlist;
        const genreFilter = filterGenre === 'all' || (book.genre && book.genre.toLowerCase() === filterGenre);
        const readStatusFilter =
          filterReadStatus === 'all' ||
          (filterReadStatus === 'read' && book.hasBeenRead) ||
          (filterReadStatus === 'unread' && !book.hasBeenRead);
        return viewFilter && genreFilter && readStatusFilter;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'title':
            return a.title.localeCompare(b.title);
          case 'author':
            const authorCompare = a.author.localeCompare(b.author);
            if (authorCompare !== 0) return authorCompare;
            if (a.isSeries && b.isSeries) {
                const numA = parseInt(String(a.bookNumber), 10);
                const numB = parseInt(String(b.bookNumber), 10);
                if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
            }
            return 0;
          case 'rating':
            return (b.rating || 0) - (a.rating || 0);
          case 'copies':
            return (b.copies || 1) - (a.copies || 1);
          case 'price':
            return (b.price || 0) - (a.price || 0);
          case 'dateAdded-newest':
            return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
          case 'dateAdded-oldest':
            return new Date(a.dateAdded).getTime() - new Date(b.dateAdded).getTime();
          default:
            return 0;
        }
      });
  }, [books, sortBy, filterGenre, filterReadStatus, viewMode]);

  const EmptyState = () => (
    <div className="text-center py-24 px-6 bg-white border border-slate-200 rounded-lg shadow-sm">
      <EmptyIcon className="mx-auto h-16 w-16 text-slate-300" />
      <h3 className="mt-4 text-xl font-semibold text-slate-800 font-serif">
        {viewMode === 'wishlist' ? 'Your Wishlist is Empty' : 'Your Catalog is Empty'}
      </h3>
      <p className="mt-2 text-sm text-slate-500">
        {viewMode === 'wishlist' ? 'Add a book to your wishlist to get started.' : 'Get started by adding your first book.'}
      </p>
      <button
        onClick={handleAddBookClick}
        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-sky-700 text-white rounded-lg hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-600 font-semibold"
      >
        <PlusIcon />
        Add New Book
      </button>
    </div>
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <LoadingSpinner className="h-12 w-12 text-sky-700" />
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }
  
  if (appView === 'info') {
    return (
        <div className="min-h-screen bg-slate-100">
            <InfoPage onBack={() => setAppView('catalog')} />
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onAddBook={handleAddBookClick}
        onExport={handleExport}
        genres={genres}
        filterGenre={filterGenre}
        setFilterGenre={setFilterGenre}
        sortBy={sortBy}
        setSortBy={setSortBy}
        filterReadStatus={filterReadStatus}
        setFilterReadStatus={setFilterReadStatus}
        showFab={showFab}
        setShowFab={setShowFab}
        onLogout={handleLogout}
        onShowInfo={() => setAppView('info')}
        viewMode={viewMode}
        setViewMode={setViewMode}
      />
      <main className="lg:pl-64 transition-all duration-300">
        <header className="sticky top-0 bg-slate-100/80 backdrop-blur-sm z-20 border-b border-slate-200 lg:z-30">
            <div className="flex items-center justify-between p-4 h-16">
                <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-1 text-slate-500 hover:text-slate-800" aria-label="Open menu">
                    <MenuIcon />
                </button>
                <div className="flex-1 text-center lg:text-left">
                    <h2 className="text-xl font-semibold text-slate-800 font-serif">
                        {viewMode === 'wishlist' ? 'My Wishlist' : 'My Catalog'}
                    </h2>
                </div>
            </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8">
          {loading ? (
            <div className="flex justify-center items-center py-24">
              <LoadingSpinner className="h-10 w-10 text-sky-700" />
            </div>
          ) : sortedAndFilteredBooks.length === 0 ? (
            <EmptyState />
          ) : (
            <BookTable
              books={sortedAndFilteredBooks}
              onEdit={handleEditBook}
              onDelete={(id) => {
                const bookToDelete = books.find(b => b.id === id);
                if (bookToDelete) handleDeleteBook(bookToDelete);
              }}
            />
          )}
        </div>
      </main>

      {showFab && !isModalOpen && !isDeleteModalOpen && (
        <button
          onClick={handleAddBookClick}
          className="fixed bottom-6 right-6 bg-sky-700 text-white rounded-full p-4 shadow-lg hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-100 focus:ring-sky-600 transition-transform hover:scale-105"
          aria-label="Add new book"
        >
          <PlusIcon />
        </button>
      )}

      <BookFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveBook}
        book={editingBook}
      />
      
      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        bookTitle={deletingBook?.title}
      />
    </div>
  );
};

export default App;
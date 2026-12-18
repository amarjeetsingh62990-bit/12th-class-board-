import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Book } from '../../types';
import { BookOpen, Search, Star, Lock, CheckCircle2, Clock, Bookmark, HardDriveDownload } from 'lucide-react';
import { StudyPrivacyWrapper } from '../PrivacyShield';
import { AdUnit } from '../AdSenseUnit';

export const BooksTab: React.FC = () => {
  const { 
    books, currentUser, openCheckout, hasPendingPayment, openBookInReader, 
    toggleBookmark, isBookmarked, saveForOffline, isSavedOffline, t 
  } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [search, setSearch] = useState('');

  const categories = ['All', 'Textbook', 'Guide', 'Model Paper', 'free', 'paid'];

  const filteredBooks = books.filter(b => {
    const matchesCat = 
      selectedCategory === 'All' ? true :
      selectedCategory === 'free' ? b.priceType === 'free' :
      selectedCategory === 'paid' ? b.priceType === 'paid' :
      b.category === selectedCategory;

    const matchesSearch = b.title.toLowerCase().includes(search.toLowerCase()) || 
                          b.subject.toLowerCase().includes(search.toLowerCase()) ||
                          b.author.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleBookAction = (book: Book) => {
    if (book.priceType === 'free') {
      openBookInReader(book);
    } else {
      const isPurchased = currentUser?.purchasedBooks.includes(book.id);
      if (isPurchased) {
        openBookInReader(book);
      } else {
        openCheckout({
          id: book.id,
          type: 'book',
          title: book.title,
          subtitle: `${book.subject}${book.author ? ` • By ${book.author}` : ''}`,
          coverUrl: book.coverUrl,
          price: book.price || 99,
        });
      }
    }
  };

  return (
    <StudyPrivacyWrapper showWatermark>
      <div className="pb-24 pt-3 px-4 max-w-xl mx-auto space-y-4 animate-fade-in text-slate-100">
      
      {/* Header & Search */}
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" /> {t('booksLibrary')}
          </h2>
          <p className="text-xs text-slate-400">Read textbooks, model papers, and comprehensive guides</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by book title, author, or subject..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 shadow-sm"
          />
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all ${selectedCategory === cat ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Books List Grid */}
      <div className="grid grid-cols-1 gap-3.5 pt-1">
        {filteredBooks.length === 0 ? (
          <div className="text-center py-12 text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800">
            <p className="text-sm">
              {books.length === 0
                ? 'No books uploaded yet. Content added by Master Admin will appear here.'
                : 'No books found matching your criteria.'}
            </p>
          </div>
        ) : (
          filteredBooks.map(book => {
            const isUnlocked = currentUser?.purchasedBooks.includes(book.id) || book.priceType === 'free';
            const isPending = !isUnlocked && hasPendingPayment(book.id, 'book');
            const bookmarked = isBookmarked(book.id);
            const savedOffline = isSavedOffline(book.id);

            return (
              <div 
                key={book.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex gap-4 shadow-lg hover:border-indigo-500/50 transition-all"
              >
                {book.coverUrl ? (
                  <img 
                    src={book.coverUrl} 
                    alt={book.title} 
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-24 h-32 object-cover rounded-xl shadow-md shrink-0 border border-slate-800"
                  />
                ) : (
                  <div className="w-24 h-32 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-indigo-400 shrink-0">
                    <BookOpen className="w-8 h-8" />
                  </div>
                )}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-md">
                        {book.category} • {book.subject}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400" /> {book.rating}
                        </div>
                        <button
                          onClick={() => toggleBookmark({ id: book.id, type: 'book', title: book.title, subtitle: `${book.subject} • ${book.author}` })}
                          className={`p-1.5 rounded-lg transition-all ${bookmarked ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                          title="Bookmark Book"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-amber-400' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <h4 className="font-bold text-sm text-white line-clamp-2 leading-snug">{book.title}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">By {book.author} • {book.pages} pages</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-slate-800/80">
                    <div>
                      {book.priceType === 'free' ? (
                        <span className="text-xs font-bold text-emerald-400 uppercase tracking-wide">FREE</span>
                      ) : (
                        <span className="text-sm font-black text-white">₹{book.price}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isUnlocked && (
                        <button
                          onClick={() => saveForOffline({ id: book.id, type: 'book', title: book.title, subject: book.subject })}
                          className={`p-2 rounded-xl text-xs font-semibold border transition-all ${
                            savedOffline 
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' 
                              : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                          }`}
                          title={savedOffline ? t('savedOfflineBadge') : t('downloadOffline')}
                        >
                          {savedOffline ? <CheckCircle2 className="w-4 h-4" /> : <HardDriveDownload className="w-4 h-4" />}
                        </button>
                      )}

                      {isUnlocked ? (
                        <button
                          onClick={() => handleBookAction(book)}
                          className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition-all bg-emerald-600 hover:bg-emerald-500 text-white"
                        >
                          <BookOpen className="w-3.5 h-3.5" /> {t('readNow')}
                        </button>
                      ) : isPending ? (
                        <span className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-amber-500/15 border border-amber-500/30 text-amber-300">
                          <Clock className="w-3.5 h-3.5" /> Pending Verification
                        </span>
                      ) : (
                        <button
                          onClick={() => handleBookAction(book)}
                          className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition-all bg-indigo-600 hover:bg-indigo-500 text-white"
                        >
                          <Lock className="w-3.5 h-3.5" /> {t('buyAndRead')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <AdUnit variant="banner" />

    </div>
    </StudyPrivacyWrapper>
  );
};

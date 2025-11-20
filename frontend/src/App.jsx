import { useState } from 'react';
import FileUpload from './components/FileUpload';
import TendersList from './components/TendersList';
import TenderDetailsModal from './components/TenderDetailsModal';
import ComparisonView from './components/ComparisonView';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('upload');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedTenderId, setSelectedTenderId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedForComparison, setSelectedForComparison] = useState(new Set());
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [refreshTenders, setRefreshTenders] = useState(0);

  const handleUploadSuccess = () => {
    // Switch to tenders tab and refresh the list
    setActiveTab('tenders');
    setRefreshTrigger(prev => prev + 1);
  };

  const handleTenderClick = (tenderId) => {
    setSelectedTenderId(tenderId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTenderId(null);
  };

  const handleBookmarkChange = () => {
    setRefreshTenders(prev => prev + 1);
  };

  const handleComparisonToggle = (tenderId) => {
    setSelectedForComparison(prev => {
      const newSet = new Set(prev);
      if (newSet.has(tenderId)) {
        newSet.delete(tenderId);
      } else {
        if (newSet.size >= 5) {
          alert('You can compare up to 5 tenders at once');
          return prev;
        }
        newSet.add(tenderId);
      }
      return newSet;
    });
  };

  const handleOpenComparison = () => {
    if (selectedForComparison.size < 2) {
      alert('Please select at least 2 tenders to compare');
      return;
    }
    setIsComparisonOpen(true);
  };

  const handleClearComparison = () => {
    setSelectedForComparison(new Set());
    setIsComparisonOpen(false);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>
            <span className="logo-icon">🏛️</span>
            GovEarner
          </h1>
          <p>Rank government tenders by semantic similarity</p>
        </div>
      </header>

      <main className="app-main">
        <div className="tabs">
          <button
            className={`tab ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            Upload Capability Statement
          </button>
          <button
            className={`tab ${activeTab === 'tenders' ? 'active' : ''}`}
            onClick={() => setActiveTab('tenders')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
            </svg>
            Top 10 Tenders
          </button>
        </div>

        <div className="tab-content">
          {activeTab === 'upload' && (
            <FileUpload onUploadSuccess={handleUploadSuccess} />
          )}
          {activeTab === 'tenders' && (
            <TendersList 
              refreshTrigger={refreshTrigger}
              refreshTenders={refreshTenders}
              onTenderClick={handleTenderClick}
              selectedForComparison={selectedForComparison}
              onComparisonToggle={handleComparisonToggle}
              onOpenComparison={handleOpenComparison}
              onClearComparison={handleClearComparison}
            />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <p>Powered by OpenAI Embeddings API</p>
      </footer>

      {/* Modals rendered at app level */}
      <TenderDetailsModal
        tenderId={selectedTenderId}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onBookmarkChange={handleBookmarkChange}
      />

      <ComparisonView
        selectedTenderIds={Array.from(selectedForComparison)}
        isOpen={isComparisonOpen}
        onClose={() => setIsComparisonOpen(false)}
        onClearSelection={handleClearComparison}
      />

      {/* Floating Compare Button - shown when on tenders tab */}
      {activeTab === 'tenders' && selectedForComparison.size > 0 && (
        <div className="floating-compare-container">
          <button 
            onClick={handleOpenComparison} 
            className="floating-compare-btn"
            title={`Compare ${selectedForComparison.size} tender${selectedForComparison.size !== 1 ? 's' : ''}`}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z"></path>
            </svg>
            <span className="floating-compare-text">Compare ({selectedForComparison.size})</span>
            <span className="floating-compare-badge">{selectedForComparison.size}</span>
          </button>
          <button 
            onClick={handleClearComparison} 
            className="floating-clear-btn"
            title="Clear selection"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

export default App;

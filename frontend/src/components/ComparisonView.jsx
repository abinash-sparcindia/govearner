import { useState, useEffect } from 'react';
import { compareTenders } from '../services/api';
import './ComparisonView.css';

const ComparisonView = ({ selectedTenderIds, isOpen, onClose, onClearSelection }) => {
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && selectedTenderIds && selectedTenderIds.length > 0) {
      fetchComparison();
    }
  }, [isOpen, selectedTenderIds]);

  if (!isOpen) return null;

  const fetchComparison = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await compareTenders(selectedTenderIds);
      setTenders(result.tenders || []);
    } catch (err) {
      setError(err.message || 'Failed to load comparison data');
      setTenders([]);
    } finally {
      setLoading(false);
    }
  };

  const getSimilarityColor = (similarity) => {
    if (similarity >= 70) return '#10b981';
    if (similarity >= 50) return '#f59e0b';
    if (similarity >= 30) return '#ef4444';
    return '#6b7280';
  };

  const formatValue = (value) => {
    return value;
  };

  if (loading) {
    return (
      <div className="comparison-overlay" onClick={onClose}>
        <div className="comparison-content" onClick={(e) => e.stopPropagation()}>
          <div className="comparison-loading">
            <div className="spinner-large"></div>
            <p>Loading comparison...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="comparison-overlay" onClick={onClose}>
        <div className="comparison-content" onClick={(e) => e.stopPropagation()}>
          <div className="comparison-error">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <h3>Error</h3>
            <p>{error}</p>
            <button onClick={fetchComparison} className="retry-btn">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="comparison-overlay" onClick={onClose}>
      <div className="comparison-content" onClick={(e) => e.stopPropagation()}>
        <div className="comparison-header">
          <h2>Compare Tenders</h2>
          <div className="comparison-header-actions">
            <button onClick={onClearSelection} className="clear-selection-btn">
              Clear Selection
            </button>
            <button onClick={onClose} className="comparison-close">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>

        {tenders.length === 0 ? (
          <div className="comparison-empty">
            <p>No tenders selected for comparison</p>
          </div>
        ) : (
          <div className="comparison-table-wrapper">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>Attribute</th>
                  {tenders.map((tender) => (
                    <th key={tender.id} className="tender-column">
                      <div className="tender-header-cell">
                        <div className="tender-title-cell">{tender.title}</div>
                        <div 
                          className="similarity-badge-small" 
                          style={{ backgroundColor: getSimilarityColor(tender.similarity) }}
                        >
                          {tender.similarity}%
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="attribute-label">Similarity Score</td>
                  {tenders.map((tender) => (
                    <td key={tender.id} className="comparison-cell">
                      <div className="similarity-cell">
                        <span className="similarity-value">{tender.similarity}%</span>
                        <div 
                          className="similarity-bar" 
                          style={{ 
                            width: `${tender.similarity}%`,
                            backgroundColor: getSimilarityColor(tender.similarity)
                          }}
                        ></div>
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="attribute-label">Department</td>
                  {tenders.map((tender) => (
                    <td key={tender.id} className="comparison-cell">{tender.department}</td>
                  ))}
                </tr>
                <tr>
                  <td className="attribute-label">Deadline</td>
                  {tenders.map((tender) => (
                    <td key={tender.id} className="comparison-cell">{tender.deadline}</td>
                  ))}
                </tr>
                <tr>
                  <td className="attribute-label">Value</td>
                  {tenders.map((tender) => (
                    <td key={tender.id} className="comparison-cell">{formatValue(tender.value)}</td>
                  ))}
                </tr>
                <tr>
                  <td className="attribute-label">Description</td>
                  {tenders.map((tender) => (
                    <td key={tender.id} className="comparison-cell description-cell">
                      {tender.description}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ComparisonView;


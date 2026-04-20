import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Sparkles, Heart, Shirt, CloudRain, Sun, Moon, Plus, Crown, Settings, SlidersHorizontal, Share2, Loader2, X } from 'lucide-react';
import { supabase } from './lib/supabase';
import './index.css';

// --- FALLBACK MOCK DATA ---
const MOCK_WARDROBE = [
  { id: '1', type: 'Top', name: 'Vintage Denim Jacket', img: 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&q=80&w=400', color: 'Blue' },
  { id: '2', type: 'Top', name: 'Silk Blouse', img: 'https://images.unsplash.com/photo-1551799517-eb8f03cb5e6a?auto=format&fit=crop&q=80&w=400', color: 'White' },
  { id: '3', type: 'Bottom', name: 'High-waist Trousers', img: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&q=80&w=400', color: 'Black' },
  { id: '4', type: 'Accessory', name: 'Leather Crossbody', img: 'https://images.unsplash.com/photo-1584916201218-f4242ceb4809?auto=format&fit=crop&q=80&w=400', color: 'Tan' },
  { id: '5', type: 'Footwear', name: 'Chunky Sneakers', img: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&q=80&w=400', color: 'White' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('generator');
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState('All');
  
  // Real Backend State
  const [wardrobe, setWardrobe] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal States
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  // Upload State
  const [uploadImg, setUploadImg] = useState('');
  const [uploadName, setUploadName] = useState('');
  const [uploadType, setUploadType] = useState('Top');
  const [uploadColor, setUploadColor] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  
  const fileInputRef = useRef(null);

  // Filters State
  const [selectedOccasion, setSelectedOccasion] = useState('Casual');
  const [selectedWeather, setSelectedWeather] = useState('Sunny');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const { data: itemsData, error: itemsError } = await supabase.from('wardrobe_items').select('*').order('created_at', { ascending: false });
      const { data: outfitsData, error: outfitsError } = await supabase.from('outfits').select('*').order('created_at', { ascending: false });

      if (itemsError || !itemsData || itemsData.length === 0) {
        setWardrobe(MOCK_WARDROBE);
      } else {
        setWardrobe(itemsData);
      }

      if (outfitsError || !outfitsData || outfitsData.length === 0) {
        setOutfits([]);
      } else {
        setOutfits(outfitsData);
      }
    } catch (err) {
      console.error(err);
      setWardrobe(MOCK_WARDROBE);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    // Basic AI randomizer logic based on wardrobe matching filters
    setGenerating(true);
    
    setTimeout(async () => {
      // Find possible items
      const tops = wardrobe.filter(i => i.type === 'Top' || i.type === 'Dresses');
      const bottoms = wardrobe.filter(i => i.type === 'Bottom');
      const shoes = wardrobe.filter(i => i.type === 'Footwear');
      
      let selectedTop = tops.length > 0 ? tops[Math.floor(Math.random() * tops.length)] : MOCK_WARDROBE[0];
      let selectedBottom = bottoms.length > 0 ? bottoms[Math.floor(Math.random() * bottoms.length)] : MOCK_WARDROBE[2];
      let selectedFootwear = shoes.length > 0 ? shoes[Math.floor(Math.random() * shoes.length)] : MOCK_WARDROBE[4];
      
      const newItems = selectedTop.type === 'Dresses' ? [selectedTop, selectedFootwear] : [selectedTop, selectedBottom, selectedFootwear];
      
      // Select an aesthetic background depending on occasion
      const images = [
        'https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&q=80&w=600',
        'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=600',
        'https://images.unsplash.com/photo-1621335829175-95f437384d7c?auto=format&fit=crop&q=80&w=600'
      ];

      const generatedLook = {
        title: `${selectedOccasion} Style Vibe`,
        occasion: selectedOccasion,
        weather: selectedWeather,
        rating: Math.floor(Math.random() * 15) + 85, // Generates a rating between 85 and 99
        image: images[Math.floor(Math.random() * images.length)],
        items: newItems,
        is_saved: false
      };

      const { data, error } = await supabase.from('outfits').insert([generatedLook]).select();
      if (!error && data) {
        setOutfits([data[0], ...outfits]);
      } else {
        // Fallback for mock if db error
        setOutfits([{ ...generatedLook, id: Math.random().toString() }, ...outfits]);
      }
      
      setGenerating(false);
    }, 2500);
  };

  const handleToggleSave = async (outfitId) => {
    const outfit = outfits.find(o => o.id === outfitId);
    if (!outfit) return;

    const newValue = !outfit.is_saved;
    setOutfits(prev => prev.map(o => o.id === outfitId ? { ...o, is_saved: newValue } : o));
    await supabase.from('outfits').update({ is_saved: newValue }).eq('id', outfitId);
  };

  // UPLOAD LOGIC
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Compress/Read Image via FileReader
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadImg(reader.result); // sets base64 string
        setShowUploadModal(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const submitNewItem = async () => {
    setIsUploading(true);
    
    const newItem = {
      type: uploadType,
      name: uploadName || `My New ${uploadType}`,
      img: uploadImg,
      color: uploadColor || 'Unknown'
    };

    const { data, error } = await supabase.from('wardrobe_items').insert([newItem]).select();
    
    if (!error && data) {
      setWardrobe([data[0], ...wardrobe]);
    } else {
      // Fallback
      setWardrobe([{ ...newItem, id: Math.random().toString() }, ...wardrobe]);
    }
    
    setIsUploading(false);
    setShowUploadModal(false);
    setUploadImg('');
    setUploadName('');
    setActiveTab('wardrobe');
  };

  // Derived state for the UI
  const filteredWardrobe = filter === 'All' ? wardrobe : wardrobe.filter(i => i.type === filter);
  const savedOutfits = outfits.filter(o => o.is_saved);

  const btnAnim = {
    whileHover: { scale: 1.05 },
    whileTap: { scale: 0.95 }
  };

  // Modal Component overlay
  const ModalOverlay = ({ children, onClose }) => (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(5px)' }}>
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} style={{ position: 'relative', width: '90%', maxWidth: '400px' }} className="glass-panel">
        <button onClick={onClose} style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}><X size={24} /></button>
        {children}
      </motion.div>
    </div>
  );

  return (
    <>
      {/* HIDDEN FILE UPLOAD INPUT */}
      <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileChange} />

      <nav className="glass-nav">
        <motion.button {...btnAnim} className={`nav-link ${activeTab === 'wardrobe' ? 'active' : ''}`} onClick={() => setActiveTab('wardrobe')}>
          <Shirt size={20} /> Wardrobe
        </motion.button>
        <motion.button {...btnAnim} className={`nav-link ${activeTab === 'generator' ? 'active' : ''}`} onClick={() => setActiveTab('generator')}>
          <Sparkles size={20} /> AI Stylist
        </motion.button>
        <motion.button {...btnAnim} className={`nav-link ${activeTab === 'saved' ? 'active' : ''}`} onClick={() => setActiveTab('saved')}>
          <Heart size={20} /> Saved
        </motion.button>
      </nav>

      <div style={{ marginTop: '5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <h1 style={{ margin: 0 }}>Clos8</h1>
            <span className="badge-pro">PRO <Crown size={12} style={{display: 'inline-block', verticalAlign: 'text-top'}}/></span>
          </div>
          <p>Your Personal AI Fashion Assistant</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <motion.button {...btnAnim} className="btn-icon" onClick={() => fileInputRef.current.click()}><Camera size={20} /></motion.button>
          <motion.button {...btnAnim} className="btn-icon" onClick={() => setShowSettingsModal(true)}><Settings size={20} /></motion.button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="loader" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} style={{display: 'flex', justifyContent: 'center', marginTop: '4rem'}}>
            <Loader2 className="animate-spin" size={32} color="var(--accent-color)" />
          </motion.div>
        ) : (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="dashboard-grid"
          >
            {activeTab === 'generator' && (
              <>
                <div className="main-content">
                  <div className="glass-panel ai-generator" style={{ marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                      <div>
                        <h2>Smart Stylist Mode</h2>
                        <p>Tell the AI what you're dressing for today.</p>
                      </div>
                      <Sparkles size={40} color="var(--accent-color)" />
                    </div>
                    
                    <div className="filter-scroll">
                      {['Casual', 'Party', 'Office', 'Date', 'Gym'].map(occ => (
                        <motion.button 
                          key={occ} 
                          {...btnAnim}
                          className="btn-secondary" 
                          style={{ 
                            whiteSpace: 'nowrap',
                            background: selectedOccasion === occ ? 'var(--accent-gradient)' : '',
                            color: selectedOccasion === occ ? 'white' : ''
                          }}
                          onClick={() => setSelectedOccasion(occ)}
                        >
                          {occ}
                        </motion.button>
                      ))}
                    </div>

                    <div className="filter-scroll" style={{ marginBottom: '2rem' }}>
                      <motion.button {...btnAnim} className="btn-secondary" onClick={() => setSelectedWeather('Sunny')} style={{background: selectedWeather === 'Sunny' ? 'rgba(255,255,255,0.2)' : ''}}><Sun size={16} /> Sunny</motion.button>
                      <motion.button {...btnAnim} className="btn-secondary" onClick={() => setSelectedWeather('Rainy')} style={{background: selectedWeather === 'Rainy' ? 'rgba(255,255,255,0.2)' : ''}}><CloudRain size={16} /> Rainy</motion.button>
                      <motion.button {...btnAnim} className="btn-secondary" onClick={() => setSelectedWeather('Evening')} style={{background: selectedWeather === 'Evening' ? 'rgba(255,255,255,0.2)' : ''}}><Moon size={16} /> Evening</motion.button>
                    </div>

                    <motion.button {...btnAnim} className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleGenerate}>
                      {generating ? (
                         <><Loader2 className="animate-spin" size={18} /> Compiling Styles...</>
                      ) : (
                        <>Generate Pick <Sparkles size={18} /></>
                      )}
                    </motion.button>
                  </div>

                  <h2>Recommended Looks</h2>
                  {outfits.length === 0 ? (
                      <p style={{marginTop: '1rem', color: 'var(--text-secondary)'}}>No outfits generated yet. Click "Generate Pick"!</p>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                      {outfits.map((outfit, i) => (
                        <motion.div 
                          key={outfit.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.1 }}
                          className="glass-panel" 
                          style={{ padding: '0', overflow: 'hidden' }}
                        >
                          <div style={{ height: '300px', position: 'relative' }}>
                            <img src={outfit.image} alt={outfit.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            <div style={{ position: 'absolute', top: '1rem', right: '1rem', display: 'flex', gap: '0.5rem' }}>
                              <motion.button 
                                {...btnAnim}
                                onClick={() => handleToggleSave(outfit.id)}
                                className="btn-icon" 
                                style={{ width: '36px', height: '36px', background: 'rgba(0,0,0,0.5)', border: 'none' }}
                              >
                                <Heart size={16} color={outfit.is_saved ? 'var(--accent-color)' : 'white'} fill={outfit.is_saved ? 'var(--accent-color)' : 'none'} />
                              </motion.button>
                            </div>
                            <div style={{ position: 'absolute', bottom: '1rem', left: '1rem' }}>
                              <span className="badge" style={{ background: 'rgba(0,0,0,0.6)' }}>{outfit.rating}% Match</span>
                            </div>
                          </div>
                          <div style={{ padding: '1.5rem' }}>
                            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{outfit.title}</h3>
                            <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>{outfit.occasion} • {outfit.weather}</p>
                            
                            <h4 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Features:</h4>
                            <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                              {outfit.items?.map((item, idx) => (
                                item ? <img key={item.id || idx} src={item.img} alt={item.name} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)' }} title={item.name} /> : null
                              ))}
                            </div>
                            
                            <motion.button {...btnAnim} className="btn-secondary" style={{ width: '100%', marginTop: '1rem', justifyContent: 'center', borderColor: 'var(--accent-color)', color: 'var(--accent-color)' }} onClick={() => window.open('https://amazon.com', '_blank')}>
                              Buy Similar Items
                            </motion.button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sidebar">
                  <div className="glass-panel">
                    <h3 style={{ marginBottom: '1.5rem' }}>Digital Wardrobe Stats</h3>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
                      <div style={{ background: 'var(--surface-color)', padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{wardrobe.length}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Items Digitzed</div>
                      </div>
                      <div style={{ background: 'var(--surface-color)', padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-color)' }}>{wardrobe.length * 52}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Combinations</div>
                      </div>
                    </div>

                    <motion.button {...btnAnim} className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => fileInputRef.current.click()}>
                      <Plus size={18} /> Upload New Items
                    </motion.button>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'wardrobe' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                  <h2>Your Closet</h2>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <motion.button {...btnAnim} className="btn-secondary" onClick={() => setShowSettingsModal(true)}><SlidersHorizontal size={18} /> Manage Filters</motion.button>
                    <motion.button {...btnAnim} className="btn-primary" onClick={() => fileInputRef.current.click()}><Plus size={18} /> Add Items</motion.button>
                  </div>
                </div>

                <div className="filter-scroll" style={{ marginBottom: '2rem' }}>
                  {['All', 'Top', 'Bottom', 'Dresses', 'Shoes', 'Accessory'].map(cat => (
                    <motion.button 
                      {...btnAnim}
                      key={cat} 
                      className={`nav-link ${filter === cat ? 'active' : ''}`}
                      onClick={() => setFilter(cat)}
                      style={{ padding: '0.5rem 1rem', background: filter === cat ? 'var(--surface-color)' : 'transparent', borderRadius: '100px' }}
                    >
                      {cat}
                    </motion.button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1.5rem' }}>
                  {filteredWardrobe.map((item, i) => (
                    <motion.div 
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="closet-item"
                    >
                      <img src={item.img} alt={item.name} className="closet-item-img" />
                      <div className="closet-item-overlay">
                        <div>
                          <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', marginBottom: '0.2rem' }}>{item.type}</div>
                          <div style={{ fontWeight: '600' }}>{item.name}</div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'saved' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <h2>Saved Outfits</h2>
                <p style={{ marginBottom: '2rem' }}>Your favorite AI-generated looks.</p>
                
                {savedOutfits.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '4rem', background: 'var(--surface-color)', borderRadius: 'var(--radius-lg)' }}>
                    <Heart size={48} color="var(--border-color)" style={{ margin: '0 auto 1rem' }} />
                    <h3 style={{ color: 'var(--text-secondary)' }}>No saved outfits yet.</h3>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                    {savedOutfits.map((outfit) => (
                      <div key={outfit.id} className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
                          <div style={{ height: '300px', position: 'relative' }}>
                            <img src={outfit.image} alt={outfit.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            <div style={{ position: 'absolute', top: '1rem', right: '1rem' }}>
                              <motion.button 
                                {...btnAnim} 
                                onClick={() => handleToggleSave(outfit.id)} 
                                className="btn-icon" 
                                style={{ width: '36px', height: '36px', background: 'var(--accent-color)', border: 'none' }}
                              >
                                <Heart size={16} color="white" fill="white" />
                              </motion.button>
                            </div>
                          </div>
                          <div style={{ padding: '1.5rem' }}>
                            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{outfit.title}</h3>
                            <motion.button 
                              {...btnAnim} 
                              onClick={() => alert(`Marking ${outfit.title} as worn for today in your activity logs!`)}
                              className="btn-secondary" 
                              style={{ width: '100%', marginTop: '1rem', justifyContent: 'center' }}
                            >
                              Wear This Today
                            </motion.button>
                          </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* UPLOAD MODAL */}
      <AnimatePresence>
        {showUploadModal && (
          <ModalOverlay onClose={() => setShowUploadModal(false)}>
            <h2 style={{ marginBottom: '1rem' }}>Smarter Wardrobe</h2>
            <div style={{ width: '100%', height: '200px', borderRadius: '12px', overflow: 'hidden', marginBottom: '1rem' }}>
              <img src={uploadImg} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Item Name</label>
              <input type="text" value={uploadName} onChange={(e) => setUploadName(e.target.value)} placeholder="e.g. My Favorite Hoodie" style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'white' }} />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Type</label>
              <select value={uploadType} onChange={(e) => setUploadType(e.target.value)} style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'white', appearance: 'none' }}>
                <option value="Top">Top</option>
                <option value="Bottom">Bottom</option>
                <option value="Footwear">Footwear</option>
                <option value="Accessory">Accessory</option>
                <option value="Dresses">Dresses</option>
              </select>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Color Dominance</label>
              <input type="text" value={uploadColor} onChange={(e) => setUploadColor(e.target.value)} placeholder="e.g. Black, Navy, Crimson" style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'white' }} />
            </div>

            <motion.button {...btnAnim} onClick={submitNewItem} className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={isUploading}>
              {isUploading ? <Loader2 className="animate-spin" /> : 'Digitize Item into Closet'}
            </motion.button>
          </ModalOverlay>
        )}

        {/* SETTINGS MODAL */}
        {showSettingsModal && (
          <ModalOverlay onClose={() => setShowSettingsModal(false)}>
            <h2 style={{ marginBottom: '1.5rem' }}>Settings & Filters</h2>
            
            <div style={{ background: 'var(--surface-color)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <strong>Account Tier</strong>
                <span className="badge-pro">PRO ACTIVE</span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>You have unlimited AI generations available.</p>
            </div>

            <div style={{ background: 'var(--surface-color)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
              <strong>AI Color Matching</strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                <input type="checkbox" defaultChecked id="color-match" />
                <label htmlFor="color-match" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Strictly avoid clashing colors</label>
              </div>
            </div>

            <motion.button {...btnAnim} onClick={() => setShowSettingsModal(false)} className="btn-primary" style={{ width: '100%', justifyContent: 'center', background: 'var(--surface-color)' }}>
              Close Settings
            </motion.button>
          </ModalOverlay>
        )}
      </AnimatePresence>
    </>
  );
}

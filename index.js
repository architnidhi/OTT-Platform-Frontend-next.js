\
  import React, { useEffect, useState, useRef, useCallback } from 'react'
  import dynamic from 'next/dynamic'
  const ReactPlayer = dynamic(() => import('react-player'), { ssr: false })

  // small helper to fetch initial movies from API
  async function fetchMovies(limit=100){
    try{
      const res = await fetch('/api/movies');
      const j = await res.json();
      return j.movies.slice(0, limit);
    }catch(e){
      console.error('fetch error', e);
      // fallback: generate small set locally
      const GENRES = ['Action','Drama','Comedy','Sci-Fi','Horror','Romance','Thriller'];
      const makeMovie = (id)=>({
        id,
        title:`Movie Title ${id}`,
        genre:GENRES[id%GENRES.length],
        rating: (Math.round((Math.random()*4 + 1)*10)/10),
        year:2000+(id%25),
        duration:`${90+(id%60)} min`,
        poster:`https://picsum.photos/seed/movie${id}/400/600`,
        trailer:`https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4`,
        synopsis:'Lorem ipsum dolor sit amet...'
      })
      return Array.from({length:120}).map((_,i)=>makeMovie(i+1))
    }
  }

  const LSK_REVS = 'ott_reviews_v1';
  const LSK_WL = 'ott_watchlist_v1';

  export default function Home(){
    const [allMovies, setAllMovies] = useState([]);
    const [movies, setMovies] = useState([]);
    const [featured, setFeatured] = useState([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const carouselTimer = useRef(null);

    const [pageSize] = useState(24);
    const loadingRef = useRef(false);

    const [query, setQuery] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [searchMode, setSearchMode] = useState(false);

    const [selected, setSelected] = useState(null);

    const [reviews, setReviews] = useState(()=>{ try{ return JSON.parse(localStorage.getItem(LSK_REVS)||'{}') }catch(e){return{}} });
    const [watchlist, setWatchlist] = useState(()=>{ try{ return JSON.parse(localStorage.getItem(LSK_WL)||'[]') }catch(e){return[]} });

    useEffect(()=>{ fetchMovies(200).then(list=>{ setAllMovies(list); setMovies(list.slice(0,24)); setFeatured(list.slice(0,8)); }) },[])

    useEffect(()=>{ carouselTimer.current = setInterval(()=> setActiveIndex(i=> (i+1)%Math.max(1,featured.length)), 4000); return ()=>clearInterval(carouselTimer.current) },[featured.length]);

    useEffect(()=>{ if(!query){ setSuggestions([]); return; } const q = query.toLowerCase(); const s = allMovies.filter(m=> m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q)).slice(0,8); setSuggestions(s); },[query, allMovies]);

    useEffect(()=> localStorage.setItem(LSK_REVS, JSON.stringify(reviews)),[reviews]);
    useEffect(()=> localStorage.setItem(LSK_WL, JSON.stringify(watchlist)),[watchlist]);

    useEffect(()=>{
      const obs = new IntersectionObserver(entries=>{
        entries.forEach(entry=>{
          if(entry.isIntersecting && !loadingRef.current){
            loadMore();
          }
        })
      },{rootMargin:'200px'});
      const sentinel = document.getElementById('scroll-sentinel');
      if(sentinel) obs.observe(sentinel);
      return ()=> obs.disconnect();
    },[movies, allMovies]);

    const loadMore = useCallback(()=>{
      if(loadingRef.current) return;
      loadingRef.current = true;
      setTimeout(()=>{
        setMovies(prev=>{
          const start = prev.length;
          const more = allMovies.slice(start, start+pageSize);
          return [...prev, ...more];
        });
        loadingRef.current = false;
      },600)
    },[allMovies, pageSize]);

    function addReview(movieId, username, rating, comment){
      setReviews(prev=>{
        const cur = prev[movieId] || [];
        return {...prev, [movieId]: [{username, rating, comment, date: new Date().toISOString()}, ...cur]};
      });
    }
    function avgRating(movieId){
      const r = reviews[movieId] || [];
      if(r.length===0) return null;
      const a = r.reduce((s,x)=>s+x.rating,0)/r.length;
      return Math.round(a*10)/10;
    }
    function toggleWatch(movieId){
      setWatchlist(prev=>{ const exists = prev.includes(movieId); if(exists) return prev.filter(x=>x!==movieId); return [movieId, ...prev]; });
    }

    return (
      <div className="app">
        <nav className="nav">
          <div className="brand">OTTLite</div>
          <div className="search">
            <input placeholder="Search movies, genres, actors..." value={query} onChange={e=>{ setQuery(e.target.value); setSearchMode(true); }} onFocus={()=>setSearchMode(true)} />
            {searchMode && suggestions.length>0 && (
              <div className="suggestions">
                {suggestions.map(s=>(
                  <div key={s.id} className="sugg" onClick={()=>{ setSelected(s); setSearchMode(false); setQuery(''); }}>
                    <img src={s.poster} alt=""/><div>{s.title} <small>{s.genre}</small></div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="nav-actions"><button className="btn" onClick={()=>window.scrollTo({top:document.body.scrollHeight, behavior:'smooth'})}>Browse</button></div>
        </nav>

        <main>
          <section className="carousel">
            <div className="carousel-track" style={{transform:`translateX(-${activeIndex*100}%)`}}>
              {featured.map(m=>(
                <div className="carousel-item" key={m.id}>
                  <img src={m.poster} alt=""/>
                  <div className="overlay">
                    <h2>{m.title}</h2>
                    <p>{m.genre} • {m.year}</p>
                    <div>
                      <button className="btn" onClick={()=>setSelected(m)}>Watch Now</button>
                      <button className="btn ghost" onClick={()=>toggleWatch(m.id)}>{watchlist.includes(m.id)?'In Watchlist':'Add'}</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="controls">
              <button onClick={()=>setActiveIndex(i=> (i-1+featured.length)%featured.length)}>◀</button>
              <button onClick={()=>setActiveIndex(i=> (i+1)%featured.length)}>▶</button>
            </div>
          </section>

          <div className="container">
            <div className="category">
              <h3>Trending Now</h3>
              <div className="row">
                {allMovies.slice(8,20).map(m=>(
                  <div className="card" key={m.id} onClick={()=>setSelected(m)}>
                    <img src={m.poster} alt=""/>
                    <div className="card-info">
                      <strong>{m.title}</strong>
                      <small>{m.genre} • {m.year}</small>
                      <div className="card-actions">
                        <button className="small" onClick={(e)=>{ e.stopPropagation(); toggleWatch(m.id); }}>{watchlist.includes(m.id)?'★':'☆'}</button>
                        <button className="small ghost" onClick={(e)=>{ e.stopPropagation(); setSelected(m); }}>Details</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <h2 style={{marginTop:24}}>All Movies</h2>
            <div className="grid">
              {movies.map(m=>(
                <div className="grid-card" key={m.id} onClick={()=>setSelected(m)}>
                  <img src={m.poster} alt=""/>
                  <div className="g-info">
                    <div className="g-title">{m.title}</div>
                    <div className="g-meta">{m.genre} • {m.duration} • {m.year}</div>
                    <div className="g-rating">{avgRating(m.id) ?? m.rating} ⭐</div>
                  </div>
                </div>
              ))}
              <div id="scroll-sentinel" style={{height:1}}></div>
            </div>
            <div className="loader" style={{textAlign:'center',padding:20}}>Loading more...</div>
          </div>
        </main>

        <footer className="footer">© OTTLite • Privacy • Terms</footer>

        {selected && <DetailsModal movie={selected} onClose={()=>setSelected(null)} reviews={reviews} addReview={addReview} avgRating={avgRating} watchlist={watchlist} toggleWatch={toggleWatch} />}

        <style jsx>{`
          :root{ --bg:#0b0f14; --card:#0f1720; --muted:#9aa3b2; --accent:#e50914; }
          .app{ min-height:100vh; background:linear-gradient(180deg,#050608, #07101a); color:#fff; }
          .nav{ display:flex; align-items:center; gap:16px; padding:16px 24px; position:sticky; top:0; background:rgba(6,8,12,0.6); backdrop-filter:blur(6px); z-index:40; }
          .brand{ font-weight:700; font-size:20px; color:var(--accent); }
          .search{ position:relative; flex:1; }
          .search input{ width:100%; padding:10px 12px; border-radius:6px; border:1px solid rgba(255,255,255,0.06); background:#081018; color:#fff; }
          .suggestions{ position:absolute; left:0; right:0; top:42px; background:var(--card); border-radius:8px; padding:8px; box-shadow:0 6px 20px rgba(0,0,0,0.6); max-height:320px; overflow:auto; }
          .sugg{ display:flex; gap:8px; padding:6px; cursor:pointer; align-items:center }
          .sugg img{ width:40px; height:60px; object-fit:cover; border-radius:4px }
          .btn{ background:var(--accent); color:#fff; border:none; padding:8px 12px; border-radius:6px; cursor:pointer }
          .btn.ghost, .small.ghost{ background:transparent; border:1px solid rgba(255,255,255,0.08); }
          .nav-actions .btn{ margin-left:8px }

          .carousel{ position:relative; height:380px; overflow:hidden; margin-top:12px }
          .carousel-track{ display:flex; transition:transform .6s ease; height:100% }
          .carousel-item{ min-width:100%; position:relative }
          .carousel-item img{ width:100%; height:100%; object-fit:cover; filter:brightness(0.6) }
          .overlay{ position:absolute; left:6%; top:20%; color:#fff }
          .overlay h2{ font-size:36px; margin:0 0 6px }
          .controls{ position:absolute; right:12px; bottom:12px; display:flex; gap:8px }
          .controls button{ background:rgba(0,0,0,0.5); color:#fff; border:none; padding:8px 10px; border-radius:6px; cursor:pointer }

          .container{ padding:18px 24px; }
          .category{ margin-bottom:18px }
          .category h3{ margin:0 0 6px }
          .row{ display:flex; gap:12px; overflow:auto; padding-bottom:6px }
          .card{ min-width:160px; background:var(--card); border-radius:10px; overflow:hidden; cursor:pointer }
          .card img{ width:160px; height:240px; object-fit:cover; display:block }
          .card-info{ padding:8px }
          .card-actions{ display:flex; gap:6px; margin-top:6px }
          .small{ padding:6px 8px; border-radius:6px; border:none; cursor:pointer }

          .grid{ display:grid; grid-template-columns: repeat(auto-fill, minmax(160px,1fr)); gap:14px }
          .grid-card{ background:var(--card); border-radius:8px; overflow:hidden; cursor:pointer }
          .grid-card img{ width:100%; height:240px; object-fit:cover }
          .g-info{ padding:8px }
          .g-title{ font-weight:600 }
          .g-meta{ color:var(--muted); font-size:13px }

          .footer{ padding:18px; text-align:center; color:var(--muted); margin-top:20px }

          .modal{ position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.7); z-index:80 }
          .modal-content{ width:90%; max-width:1000px; background:linear-gradient(180deg, rgba(6,8,11,0.9), rgba(8,12,16,0.95)); border-radius:12px; padding:14px }
          .close{ position:absolute; right:18px; top:12px; background:transparent; color:#fff; border:none; font-size:20px }
          .modal-body{ display:flex; gap:12px }
          .left{ width:320px }
          .left img{ width:100%; border-radius:8px }
          .right{ flex:1 }
          .player{ background:#000; border-radius:8px; overflow:hidden }
          .review-box input, .review-box textarea{ width:100%; padding:8px; margin:6px 0; border-radius:6px; border:1px solid rgba(255,255,255,0.06); background:#081018; color:#fff }
          .stars .star{ cursor:pointer; font-size:22px; opacity:0.5 }
          .stars .on{ opacity:1; color:gold }
          .reviews-list{ margin-top:12px }
          .rev{ background:rgba(255,255,255,0.03); padding:8px; border-radius:6px; margin-bottom:8px }

          @media (max-width:800px){
            .modal-body{ flex-direction:column }
            .left{ width:100% }
            .carousel{ height:240px }
          }
        `}</style>
      </div>
    )
  }

  function DetailsModal({movie, onClose, reviews, addReview, avgRating, watchlist, toggleWatch}){
    const [username,setUsername]=useState('Guest');
    const [rating,setRating]=useState(5);
    const [comment,setComment]=useState('');
    if(!movie) return null;
    return (
      <div className="modal" onClick={onClose}>
        <div className="modal-content" onClick={e=>e.stopPropagation()}>
          <button className="close" onClick={onClose}>✕</button>
          <div className="modal-body">
            <div className="left">
              <img src={movie.poster} alt=""/>
              <div className="meta">
                <h2>{movie.title}</h2>
                <div>{movie.genre} • {movie.duration} • {movie.year}</div>
                <div>Avg Rating: {avgRating(movie.id) ?? movie.rating} ⭐ ({(reviews[movie.id]||[]).length} reviews)</div>
                <div className="watch-actions" style={{marginTop:8}}>
                  <button className="btn" onClick={()=>alert('Play full content - replace with player + auth')}>Play</button>
                  <button className="btn ghost" onClick={()=>toggleWatch(movie.id)}>{watchlist.includes(movie.id)?'Remove':'Add'} Watchlist</button>
                </div>
              </div>
            </div>
            <div className="right">
              <div className="player">
                <ReactPlayer url={movie.trailer} controls width="100%" height="240px"/>
              </div>
              <p className="synopsis" style={{marginTop:12}}>{movie.synopsis}</p>

              <section className="review-box" style={{marginTop:12}}>
                <h4>Leave a review</h4>
                <input placeholder="Your name" value={username} onChange={e=>setUsername(e.target.value)} />
                <div className="stars" style={{marginTop:8}}>
                  { [1,2,3,4,5].map(s=> (
                    <span key={s} className={s<=rating? 'star on':'star'} onClick={()=>setRating(s)}>★</span>
                  ))}
                </div>
                <textarea maxLength={250} placeholder="Comment (max 250 chars)" value={comment} onChange={e=>setComment(e.target.value)} />
                <div style={{display:'flex',gap:8, marginTop:6}}>
                  <button className="btn" onClick={()=>{ if(!comment.trim()){ alert('Add a comment'); return;} addReview(movie.id, username, rating, comment); setComment(''); }}>Submit</button>
                  <div style={{alignSelf:'center',opacity:0.7}}>{comment.length}/250</div>
                </div>

                <div className="reviews-list" style={{marginTop:12}}>
                  {(reviews[movie.id] || []).map((r,i)=> (
                    <div key={i} className="rev">
                      <strong>{r.username}</strong> <small>{new Date(r.date).toLocaleString()}</small>
                      <div>Rating: {r.rating} ⭐</div>
                      <p>{r.comment}</p>
                    </div>
                  ))}
                </div>
              </section>

            </div>
          </div>
        </div>
      </div>
    )
  }

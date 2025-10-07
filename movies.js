export default function handler(req, res) {
  const GENRES = ['Action','Drama','Comedy','Sci-Fi','Horror','Romance','Thriller'];
  function makeMovie(id){
    const g = GENRES[id % GENRES.length];
    return {
      id: id,
      title: `Movie Title ${id}`,
      genre: g,
      rating: Math.round((Math.random()*4 + 1)*10)/10,
      year: 2000 + (id % 25),
      duration: `${90 + (id % 60)} min`,
      poster: `https://picsum.photos/seed/movie${id}/400/600`,
      trailer: `https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4`,
      synopsis: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero.'
    }
  }
  const list = Array.from({length:200}).map((_,i)=>makeMovie(i+1));
  res.setHeader('Content-Type','application/json');
  res.status(200).json({movies: list});
}

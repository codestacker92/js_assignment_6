
let movies = [];
let trends = [];
let moviePanelOpen = false;
let moviePanel = document.querySelector('#moviePanel');
const MAX_TRENDS = 6;
let latestDiv = document.querySelector('#latest');
let resultsDiv = document.querySelector('#results');

let watchList = [];
let watchPanelOpen = false;

let currentMovie = null;
const WATCH_STORAGE_KEY = 'movieMaverick_watchList';

function loadWatchList(){
  try{
    const raw = localStorage.getItem(WATCH_STORAGE_KEY);
    watchList = raw ? JSON.parse(raw) : [];
  }catch(e){
    watchList = [];
  }
  updateWatchCount();
  renderWatchList();
}

function saveWatchList(){
  localStorage.setItem(WATCH_STORAGE_KEY, JSON.stringify(watchList));
  updateWatchCount();
}

function updateWatchCount(){
  const badge = document.querySelector('#watchCount');
  if(badge){ badge.innerText = watchList.length; }
}

function toggleWatchPanel(){
  const panel = document.querySelector('#watchPanel');
  if(!panel) return;
  watchPanelOpen = !watchPanelOpen;
  if(watchPanelOpen) panel.classList.add('open');
  else panel.classList.remove('open');
}

function renderWatchList(){
  const wrap = document.querySelector('#watchItems');
  if(!wrap) return;
  wrap.innerHTML = '';
  for(const m of watchList){
    const row = document.createElement('div');
    row.className = 'watchRow';

    const img = document.createElement('img');
    img.src = m.poster_path ? `https://image.tmdb.org/t/p/w185${m.poster_path}` : 'https://placeholdit.com/185x278';
    img.alt = m.title || 'movie';
    row.appendChild(img);

    const name = document.createElement('div');
    name.className = 'watchName';
    name.innerText = m.title || 'Untitled';
    row.appendChild(name);

    const rm = document.createElement('div');
    rm.className = 'watchRemove';
    rm.innerText = 'X';
    rm.onclick = () => removeFromWatchList(m.id);
    row.appendChild(rm);

    row.onclick = (e) => {
      if(e.target === rm) return;
      getMovieDetails(m.id);
      toggleWatchPanel();
      toggleMoviePanel();
    };

    wrap.appendChild(row);
  }
}

function addToWatchList(movie){
  if(!movie || !movie.id) return;
  if(watchList.some(m => m.id === movie.id)) return;

  watchList.unshift({
    id: movie.id,
    title: movie.title,
    poster_path: movie.poster_path
  });
  saveWatchList();
  renderWatchList();
}

function addCurrentMovieToWatchList(){
  if(currentMovie == null) return;
  addToWatchList({
    id: currentMovie.id,
    title: currentMovie.title,
    poster_path: currentMovie.posterPath
  });
}

function removeFromWatchList(id){
  watchList = watchList.filter(m => m.id !== id);
  saveWatchList();
  renderWatchList();
}

function startup(){
  loadWatchList();
  getTrending();
}

const API_KEY = 'e1d704e8dc38314d1c25c1bf6b00a99c';
const BASE_URL = 'https://api.themoviedb.org/3';

async function getTrending() {
  const url = `${BASE_URL}/trending/movie/week?api_key=${API_KEY}`;

  const response = await fetch(url);
  if(!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

  const data = await response.json();
  trends = data.results.map(json => Movie.fromJson(json));
  displayTrends();
}


async function searchMovies() {
  let query = document.querySelector('#txtSearch').value;
  const url = `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`;

  const response = await fetch(url);

  if(!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();

  movies = data.results.map(json => Movie.fromJson(json));
  showPosters();
  
  const rect = document.querySelector('#results').getBoundingClientRect();
  
  window.scrollTo({
    top: 2000,
    behavior: 'smooth'
  });
}

function displayTrends() {
  latestDiv.innerHTML = '';
  for(let i = 0; i < trends.length && i < MAX_TRENDS; i++) {
    if(trends[i].posterPath == null) {
      continue;
    }
    let poster = document.createElement('img');
    poster.classList.add('smlPoster');
    poster.setAttribute('alt', trends[i].title);
    poster.setAttribute('id', trends[i].id);
    poster.setAttribute('src', `https://image.tmdb.org/t/p/w342${trends[i].posterPath}`);
    poster.setAttribute('onclick', 'getMovieDetails(this.id);');
    latestDiv.appendChild(poster);
  } // for
}

async function getMovieDetails(id) {
  let url = `${BASE_URL}/movie/${id}?api_key=${API_KEY}&language=en-US`;

  let response = await fetch(url);

  if(!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  let data = await response.json();

  let movie = Movie.fromJson(data);

  currentMovie = movie;

  moviePanel.innerHTML = '';

  let controls = document.createElement('div');
  controls.setAttribute('id', 'controls');

  let closeBtn = document.createElement('span');
  closeBtn.setAttribute('id', 'closeBtn');
  closeBtn.innerText = 'X';
  closeBtn.setAttribute('onclick', 'toggleMoviePanel();');
  controls.appendChild(closeBtn);
  moviePanel.appendChild(controls);

  let leftPanel = document.createElement('div');
  leftPanel.classList.add('leftMoviePanel');

  let poster = document.createElement('img');
  poster.src = `https://image.tmdb.org/t/p/w342${movie.posterPath}`;
  poster.classList.add('largePoster');
  leftPanel.appendChild(poster);

  let title = document.createElement('h1');
  title.innerText = movie.title;
  leftPanel.appendChild(title);

  let overview = document.createElement('p');
  overview.innerText = movie.overview;
  leftPanel.appendChild(overview);

  let year = document.createElement('div');
  year.innerText = movie.releaseDate;
  year.classList.add('year');
  leftPanel.appendChild(year);

  let rating = document.createElement('div');
  rating.innerText = `rating: ${movie.voteAverage}`;
  rating.classList.add('rating');
  leftPanel.appendChild(rating);

  moviePanel.appendChild(leftPanel);

  let rightPanel = document.createElement('div');
  rightPanel.classList.add('rightMoviePanel');

  url = `${BASE_URL}/movie/${id}/videos?api_key=${API_KEY}`;

  response = await fetch(url);

  if(!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  data = await response.json();

  videos = data.results.map(json => MovieVideo.fromJson(json));

  for(let i = 0; i < videos.length; i++) {
    if(videos[i].type === 'Teaser' && videos[i].site === 'YouTube') {
      let vid = document.createElement('iframe');
      vid.src = `https://www.youtube.com/embed/${videos[i].key}`;
      vid.classList.add('video');
      vid.title = videos[i].title;
      vid.allow = 'accelerometer; autoplay; web-share';
      vid.allowFullscreen = true;
      vid.width = '560';
      vid.height = '315';

      rightPanel.appendChild(vid);
      break;
    } // if
  } // for

  let watchBtn = document.createElement('button');
  watchBtn.type = 'button';
  watchBtn.innerText = 'Add to Watchlist';
  watchBtn.classList.add('watchBtn');
  watchBtn.setAttribute('id', 'addWatchBtn');
  watchBtn.setAttribute('onclick', 'addCurrentMovieToWatchList();');

  rightPanel.appendChild(watchBtn);

  moviePanel.appendChild(rightPanel);

  toggleMoviePanel();
} // getMovieDetails()

function showPosters() {
  resultsDiv.innerHTML = '';
  for(let i = 0; i < movies.length; i++) {
    if(movies[i].posterPath !== null) {
      let poster = document.createElement('img');
      poster.setAttribute('alt', movies[i].title);
      poster.setAttribute('id', movies[i].id);
      poster.classList.add('poster');
      poster.setAttribute('src', `https://image.tmdb.org/t/p/w342${movies[i].posterPath}`);
      poster.setAttribute('onclick', 'getMovieDetails(this.id);');
      resultsDiv.appendChild(poster);
    } // if
  } // for
} // showPosters()

function toggleMoviePanel() {
  if(!moviePanelOpen) {
    $('#moviePanel').animate({
      bottom: 0
    }, 320, 'swing');
  }
  else {
    $('#moviePanel').animate({
      bottom: -750
    }, 260, 'swing');
  }
  moviePanelOpen = !moviePanelOpen;
} // toggleMoviePanel()

let menuOpen = false;

function toggleMenu() {
  if(!menuOpen) {
    $('nav').animate({
      right: 0
    }, 320, 'swing');
  }
  else {
    $('nav').animate({
      right: -226
    }, 260, 'swing');
  }
  menuOpen = !menuOpen;
} // toggleMenu()

function showBox(num) {

  $('#lightbox').css('visibility', 'visible');

  $('#lightboxImage').attr('src', 'assets/images/pic' + num + '.png');
} // showBox()

function hideBox() {
  $('#lightbox').css('visibility', 'hidden');
} // hideBox()

$(document).ready(startup);

function closeNav() {
  $('nav').animate({
      right: -226
    }, 220, 'swing');
    menuOpen = false;
} // closeNav()
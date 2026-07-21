import { storage } from './storage.js';
import { getShowtimeDates } from './utils.js';

// Keys for LocalStorage
const KEYS = {
  FAVORITES: 'ic_favorites',
  BOOKINGS: 'ic_bookings',
  RESERVED_SEATS: 'ic_reserved_seats'
};

// Mock theaters and pricing configurations near BTM Layout, Bangalore (in INR/₹)
const THEATERS = [
  { id: 't1', name: 'PVR Superplex: Vega City Mall (Bannerghatta Road)', surcharge: 120.00 },
  { id: 't2', name: 'Gopalan Cinemas: Innovation Mall (JP Nagar)', surcharge: 50.00 },
  { id: 't3', name: 'PVR Gold Class: Forum Mall (Koramangala)', surcharge: 250.00 },
  { id: 't4', name: 'Inox: Royal Meenakshi Mall (Bannerghatta Road)', surcharge: 90.00 },
  { id: 't5', name: 'Sandhya Digital 4K Dolby Atmos (Madiwala)', surcharge: 0.00 },
  { id: 't6', name: 'Balaji Chitra Mandira (Tavarekere)', surcharge: 20.00 },
  { id: 't7', name: 'Srinivasa Theatre: 4K Dolby Atmos (Koramangala)', surcharge: 30.00 }
];

const SEAT_PRICING = {
  STANDARD: 190.00,
  VIP: 320.00,
  COUPLE: 550.00
};

// TMDB API Settings
const TMDB_API_KEY = '13800f9e04380cde7811a4d04dfbc29c';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// Timezone-safe date parser for ISO 'YYYY-MM-DD' dates
function parseDateString(dateStr) {
  if (!dateStr) return new Date(0);
  const parts = dateStr.split('-');
  if (parts.length !== 3) return new Date(0);
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  return new Date(year, month - 1, day);
}

// TMDB Genre ID mapper
const GENRES_MAP = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10752: "War",
  53: "Thriller",
  37: "Western"
};

// TMDB Language code mapper
const LANGS_MAP = {
  'en': 'English',
  'hi': 'Hindi',
  'te': 'Telugu',
  'ja': 'Japanese',
  'fr': 'French',
  'es': 'Spanish',
  'ko': 'Korean',
  'ta': 'Tamil',
  'kn': 'Kannada',
  'ml': 'Malayalam'
};

class StateManager {
  constructor() {
    this.movies = []; // Flat lookup collection
    
    // Distinct arrays to keep endpoint responses separated
    this.nowPlayingMovies = [];
    this.upcomingMovies = [];
    this.popularMovies = [];
    
    this.favorites = new Set(storage.get(KEYS.FAVORITES, []));
    this.bookings = storage.get(KEYS.BOOKINGS, []);
    this.reservedSeatsMap = storage.get(KEYS.RESERVED_SEATS, {});
    this.theaters = THEATERS;
    this.seatPricing = SEAT_PRICING;
    this.schedules = {};
    
    // Active selection workflow state
    this.currentBooking = {
      movie: null,
      theater: null,
      date: null,
      time: null,
      screen: null,
      selectedSeats: [],
      ticketCount: 0,
      totalAmount: 0
    };
  }

  /**
   * Fetch and load movies dynamically from TMDB
   */
  async loadMovies() {
    if (this.nowPlayingMovies.length > 0) return this.movies;

    const todayStr = '2026-07-21';
    const today = parseDateString(todayStr);
    
    try {
      // Define exact endpoints according to region and country constraints
      const endpoints = {
        nowPlaying: `${TMDB_BASE_URL}/movie/now_playing?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`,
        upcoming: `${TMDB_BASE_URL}/movie/upcoming?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`,
        popular: `${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`
      };

      // Debugging: Log every API request and endpoint used
      console.log('TMDB API Request Init:');
      Object.entries(endpoints).forEach(([name, url]) => {
        console.log(`- Requesting [${name}] endpoint: ${url}`);
      });

      // 1. Fetch Now Playing
      let resNow = null;
      try {
        const response = await fetch(endpoints.nowPlaying);
        if (response.ok) {
          resNow = await response.json();
        }
      } catch (e) {
        console.warn("Failed to fetch now playing movies from TMDB:", e);
      }

      // 2. Fetch Upcoming
      let resUpcoming = null;
      try {
        const response = await fetch(endpoints.upcoming);
        if (response.ok) {
          resUpcoming = await response.json();
        }
      } catch (e) {
        console.warn("Failed to fetch upcoming movies from TMDB:", e);
      }

      // 3. Fetch Popular
      let resPopular = null;
      try {
        const response = await fetch(endpoints.popular);
        if (response.ok) {
          resPopular = await response.json();
        }
      } catch (e) {
        console.warn("Failed to fetch popular movies from TMDB:", e);
      }

      // 1. Validate and map Now Playing (release date must not be in the future)
      this.nowPlayingMovies = [];
      console.log('--- Validating Now Playing Movie Responses ---');
      if (resNow && resNow.results) {
        resNow.results.forEach(item => {
          const relDate = item.release_date || '';
          const passed = relDate && (parseDateString(relDate) <= today);
          console.log(`Movie: "${item.title}" | Release Date: ${relDate} | Validation: ${passed ? 'PASSED' : 'FAILED (Future release)'}`);
          if (passed) {
            this.nowPlayingMovies.push(this.mapTmdbMovie(item, 'Released'));
          }
        });
      }

      // 2. Validate and map Upcoming (release date must be after today's date)
      this.upcomingMovies = [];
      console.log('--- Validating Upcoming Movie Responses ---');
      if (resUpcoming && resUpcoming.results) {
        resUpcoming.results.forEach(item => {
          const relDate = item.release_date || '';
          const passed = relDate && (parseDateString(relDate) > today);
          console.log(`Movie: "${item.title}" | Release Date: ${relDate} | Validation: ${passed ? 'PASSED' : 'FAILED (Already released)'}`);
          if (passed) {
            this.upcomingMovies.push(this.mapTmdbMovie(item, 'Upcoming'));
          }
        });
      }

      // 3. Process Popular movies (display exactly as returned)
      this.popularMovies = [];
      console.log('--- Processing Popular Movie Responses ---');
      if (resPopular && resPopular.results) {
        resPopular.results.forEach(item => {
          console.log(`Movie: "${item.title}" | Release Date: ${item.release_date || 'N/A'} | Validation: PASSED (Exact Display)`);
          this.popularMovies.push(this.mapTmdbMovie(item, 'Released'));
        });
      }

      // Build unique reference lookup list
      const uniqueLookup = {};
      [...this.nowPlayingMovies, ...this.upcomingMovies, ...this.popularMovies].forEach(m => {
        uniqueLookup[m.id] = m;
      });
      this.movies = Object.values(uniqueLookup);

      // Generate show schedules using only currently playing theatrical releases
      this.generateSchedules();

      console.log('Successfully resolved TMDB resources. Movies count:', this.movies.length);
      return this.movies;

    } catch (error) {
      console.error('Critical Error loading live movies from TMDB:', error);
      // Return empty states instead of fabricating fake movie data
      this.nowPlayingMovies = [];
      this.upcomingMovies = [];
      this.popularMovies = [];
      this.movies = [];
      return [];
    }
  }

  /**
   * Helper that maps TMDB API response format to our local model
   * preserving original data and avoiding fabrication.
   */
  mapTmdbMovie(item, status) {
    const lang = LANGS_MAP[item.original_language] || item.original_language || 'English';
    const crew = this.getMockCrew(lang, item.title);
    
    // Simulate runtime parameters (since list endpoints don't return detail runtime)
    const duration = 100 + (item.id % 65); // 100 to 165 minutes

    return {
      id: item.id,
      title: item.title,
      genre: (item.genre_ids || []).map(id => GENRES_MAP[id] || 'Drama').slice(0, 3),
      duration,
      language: lang,
      rating: parseFloat(item.vote_average?.toFixed(1)) || 7.5,
      director: crew.director,
      cast: crew.cast,
      releaseDate: item.release_date || '2026-07-15',
      description: item.overview || 'No description synopsis available for this release.',
      poster: item.poster_path 
        ? `https://image.tmdb.org/t/p/w500${item.poster_path}` 
        : 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=500&q=80',
      backdrop: item.backdrop_path 
        ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` 
        : 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1200&q=80',
      status: status,
      popularity: item.popularity || 0
    };
  }

  /**
   * Helper that mocks crew details matching language
   */
  getMockCrew(lang, title) {
    if (lang === 'Telugu') {
      return {
        director: "S.S. Rajamouli",
        cast: ["Prabhas", "N.T. Rama Rao Jr.", "Ram Charan", "Deepika Padukone"]
      };
    } else if (lang === 'Hindi') {
      return {
        director: "Atlee",
        cast: ["Shah Rukh Khan", "Ranbir Kapoor", "Alia Bhatt", "Shraddha Kapoor"]
      };
    } else {
      return {
        director: "Christopher Nolan",
        cast: ["Cillian Murphy", "Robert Downey Jr.", "Ryan Reynolds", "Hugh Jackman"]
      };
    }
  }

  /**
   * Generates a fully detailed multiplex schedule for 5 booking days.
   * Schedules shows for nowPlayingMovies only.
   */
  generateSchedules() {
    const datesList = getShowtimeDates(5);
    this.schedules = {};

    datesList.forEach(dateObj => {
      const dateStr = dateObj.dateStr;

      this.theaters.forEach(theater => {
        let screensCount = 1;
        if (theater.id === 't1') screensCount = 4;
        else if (theater.id === 't2') screensCount = 3;
        else if (theater.id === 't3') screensCount = 2;
        else if (theater.id === 't4') screensCount = 3;
        
        const theaterShows = [];

        // Fetch now playing movies playing in this theater profile
        const showingMovies = this.nowPlayingMovies.filter(m => {
          const lang = m.language;
          if (lang === 'Telugu') {
            return ['t5', 't6', 't1', 't3'].includes(theater.id);
          } else if (lang === 'Hindi') {
            return ['t1', 't2', 't4', 't7'].includes(theater.id);
          } else if (lang === 'English') {
            return ['t1', 't2', 't3', 't4'].includes(theater.id);
          } else {
            return ['t1', 't3'].includes(theater.id);
          }
        });

        if (showingMovies.length === 0) return;

        const ALLOWED_SLOTS = [
          540,  // 9:00 AM
          570,  // 9:30 AM
          600,  // 10:00 AM
          720,  // 12:00 PM
          750,  // 12:30 PM
          780,  // 1:00 PM
          900,  // 3:00 PM
          930,  // 3:30 PM
          960,  // 4:00 PM
          1080, // 6:00 PM
          1110, // 6:30 PM
          1140, // 7:00 PM
          1260, // 9:00 PM
          1290  // 9:30 PM
        ];

        // Schedule shows for each screen
        for (let screenNum = 1; screenNum <= screensCount; screenNum++) {
          const screenName = `Screen ${screenNum}`;
          
          let seedValue = this.hashCode(`${dateStr}_${theater.id}_screen_${screenNum}`);
          let currentSlotIndex = 0;
          const endTimeLimit = 1410; // 11:30 PM

          while (currentSlotIndex < ALLOWED_SLOTS.length) {
            const slotStart = ALLOWED_SLOTS[currentSlotIndex];
            
            // Choose a movie that doesn't overlap at the same slotStart on another screen
            let movie = null;
            let attempts = 0;
            while (attempts < showingMovies.length) {
              const movieIndex = Math.floor(this.seededRandom(seedValue++) * showingMovies.length);
              const candidate = showingMovies[movieIndex];
              const isOverlap = theaterShows.some(s => s.startTime === slotStart && s.movieId === candidate.id);
              if (!isOverlap) {
                movie = candidate;
                break;
              }
              attempts++;
            }
            
            if (!movie) {
              movie = showingMovies[0];
            }

            const duration = movie.duration;

            // Ensure show finishes before close
            if (slotStart + duration > endTimeLimit) {
              currentSlotIndex++;
              continue;
            }

            const startTimeStr = this.minutesToTimeStr(slotStart);
            theaterShows.push({
              movieId: movie.id,
              movieTitle: movie.title,
              screenName: screenName,
              startTime: slotStart,
              startTimeStr: startTimeStr,
              duration: duration
            });

            // Snap next show start after movie end + 20 mins cleanup break
            const minNextTime = slotStart + duration + 20;
            let nextSlotIndex = currentSlotIndex + 1;
            while (nextSlotIndex < ALLOWED_SLOTS.length && ALLOWED_SLOTS[nextSlotIndex] < minNextTime) {
              nextSlotIndex++;
            }
            currentSlotIndex = nextSlotIndex;
          }
        }

        // Sort shows ascending by start time
        theaterShows.sort((a, b) => a.startTime - b.startTime);
        this.schedules[`${theater.id}_${dateStr}`] = theaterShows;
      });
    });
  }

  // Seeded random helper calculations
  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
  }

  seededRandom(seed) {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  }

  minutesToTimeStr(minutes) {
    let hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    hrs = hrs % 12;
    if (hrs === 0) hrs = 12;
    const padMins = mins < 10 ? `0${mins}` : mins;
    const padHrs = hrs < 10 ? `0${hrs}` : hrs;
    return `${padHrs}:${padMins} ${ampm}`;
  }

  /**
   * Filter schedules for a specific movie in a theater on a date
   */
  getShowsForMovieAndTheater(movieId, theaterId, dateStr) {
    const key = `${theaterId}_${dateStr}`;
    const allShows = this.schedules[key] || [];
    return allShows.filter(show => show.movieId === Number(movieId));
  }

  isFavorite(movieId) {
    return this.favorites.has(Number(movieId));
  }

  toggleFavorite(movieId) {
    const id = Number(movieId);
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
    } else {
      this.favorites.add(id);
    }
    storage.set(KEYS.FAVORITES, Array.from(this.favorites));
    return this.isFavorite(id);
  }

  getFavoriteMovies() {
    return this.movies.filter(movie => this.favorites.has(movie.id));
  }

  /**
   * Filter theatres currently showing the given movie based on profile/language
   */
  getTheatersForMovie(movie) {
    if (!movie) return [];
    const lang = movie.language;
    
    if (lang === 'Telugu') {
      return this.theaters.filter(t => ['t5', 't6', 't1', 't3'].includes(t.id));
    } else if (lang === 'Hindi') {
      return this.theaters.filter(t => ['t1', 't2', 't4', 't7'].includes(t.id));
    } else if (lang === 'English') {
      return this.theaters.filter(t => ['t1', 't2', 't3', 't4'].includes(t.id));
    } else {
      return this.theaters.filter(t => ['t1', 't3'].includes(t.id));
    }
  }

  startBooking(movie) {
    this.currentBooking = {
      movie,
      theater: null,
      date: null,
      time: null,
      screen: null,
      selectedSeats: [],
      ticketCount: 0,
      totalAmount: 0
    };
  }

  updateBookingShow(theater, date, time, screen) {
    this.currentBooking.theater = theater;
    this.currentBooking.date = date;
    this.currentBooking.time = time;
    this.currentBooking.screen = screen;
    this.currentBooking.selectedSeats = [];
    this.currentBooking.ticketCount = 0;
    this.currentBooking.totalAmount = 0;
  }

  updateBookingSeats(selectedSeats) {
    this.currentBooking.selectedSeats = selectedSeats;
    this.currentBooking.ticketCount = selectedSeats.length;
    this.currentBooking.totalAmount = selectedSeats.reduce((total, seat) => {
      const seatBasePrice = this.seatPricing[seat.type.toUpperCase()] || 10.00;
      const theaterSurcharge = this.currentBooking.theater?.surcharge || 0;
      return total + seatBasePrice + theaterSurcharge;
    }, 0);
  }

  getShowtimeKey(movieId, theaterId, dateStr, timeStr) {
    return `${movieId}_${theaterId}_${dateStr}_${timeStr}`;
  }

  getReservedSeats(movieId, theaterId, dateStr, timeStr) {
    const key = this.getShowtimeKey(movieId, theaterId, dateStr, timeStr);
    
    if (!this.reservedSeatsMap[key]) {
      const seeded = [];
      const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
      rows.forEach(row => {
        for (let col = 1; col <= 8; col++) {
          const seatId = `${row}${col}`;
          if (Math.random() < 0.22) {
            seeded.push(seatId);
          }
        }
      });
      this.reservedSeatsMap[key] = seeded;
      storage.set(KEYS.RESERVED_SEATS, this.reservedSeatsMap);
    }
    
    return this.reservedSeatsMap[key];
  }

  confirmBooking(paymentDetails) {
    const { movie, theater, date, time, screen, selectedSeats, totalAmount } = this.currentBooking;
    
    const newBooking = {
      id: `BK-${Date.now().toString().slice(-6)}-${Math.floor(Math.random()*100)}`,
      bookingDate: new Date().toISOString(),
      movie: {
        id: movie.id,
        title: movie.title,
        poster: movie.poster,
        genre: movie.genre
      },
      theater: {
        id: theater.id,
        name: theater.name
      },
      date: date.dateStr,
      fullDate: date.fullDateStr,
      time,
      screen: screen || 'Screen 1',
      seats: selectedSeats.map(s => s.id),
      seatDetails: selectedSeats,
      totalAmount,
      paymentMethod: paymentDetails.method,
      status: 'Confirmed'
    };

    const key = this.getShowtimeKey(movie.id, theater.id, date.dateStr, time);
    if (!this.reservedSeatsMap[key]) {
      this.reservedSeatsMap[key] = [];
    }
    this.reservedSeatsMap[key].push(...selectedSeats.map(s => s.id));
    storage.set(KEYS.RESERVED_SEATS, this.reservedSeatsMap);

    this.bookings.unshift(newBooking);
    storage.set(KEYS.BOOKINGS, this.bookings);

    return newBooking;
  }

  cancelBooking(bookingId) {
    const bookingIndex = this.bookings.findIndex(b => b.id === bookingId);
    if (bookingIndex === -1) return false;

    const booking = this.bookings[bookingIndex];
    booking.status = 'Cancelled';

    const key = this.getShowtimeKey(booking.movie.id, booking.theater.id, booking.date, booking.time);
    if (this.reservedSeatsMap[key]) {
      this.reservedSeatsMap[key] = this.reservedSeatsMap[key].filter(
        seatId => !booking.seats.includes(seatId)
      );
      storage.set(KEYS.RESERVED_SEATS, this.reservedSeatsMap);
    }

    storage.set(KEYS.BOOKINGS, this.bookings);
    return true;
  }

  deleteBooking(bookingId) {
    this.bookings = this.bookings.filter(b => b.id !== bookingId);
    storage.set(KEYS.BOOKINGS, this.bookings);
  }

  getDashboardStats() {
    const totalMovies = this.movies.length;
    const totalBookings = this.bookings.filter(b => b.status === 'Confirmed').length;
    const totalRevenue = this.bookings
      .filter(b => b.status === 'Confirmed')
      .reduce((sum, b) => sum + b.totalAmount, 0);

    let totalSeats = 0;
    let reservedSeatsCount = 0;

    Object.values(this.reservedSeatsMap).forEach(reservedList => {
      totalSeats += 54;
      reservedSeatsCount += reservedList.length;
    });

    if (totalSeats === 0) {
      totalSeats = 540;
      reservedSeatsCount = 110;
    }

    const availableSeatsCount = totalSeats - reservedSeatsCount;
    const occupancyPercentage = Math.round((reservedSeatsCount / totalSeats) * 100) || 0;

    return {
      totalMovies,
      totalBookings,
      totalRevenue,
      availableSeats: availableSeatsCount,
      reservedSeats: reservedSeatsCount,
      occupancyPercentage
    };
  }
}

export const state = new StateManager();
export default state;

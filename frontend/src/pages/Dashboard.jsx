import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Briefcase, CheckCircle, Clock, Cloud, Droplets, Wind } from 'lucide-react';
import { projectsApi } from '../api/api';
import axios from 'axios';
import { VoiceChatPanel } from "../components/VoiceChatPanel";
import JobAds from "./JobAds";

const API = process.env.REACT_APP_BACKEND_URL || '';

const Dashboard = () => {
  const [stats, setStats] = useState({
    total_clients: 0,
    total_projects: 0,
    active_projects: 0,
    completed_projects: 0,
    total_hours_month: 0,
  });
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
    loadWeather();
  }, []);

  const loadStats = async () => {
    try {
      const response = await projectsApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Błąd ładowania statystyk:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadWeather = async () => {
    try {
      const response = await axios.get(`${API}/api/weather/forecast`);
      setWeather(response.data);
    } catch (error) {
      console.error('Błąd ładowania pogody:', error);
    } finally {
      setWeatherLoading(false);
    }
  };

  const getWeatherIcon = (iconCode) => {
    const iconMap = {
      '01d': '☀️', '01n': '🌙',
      '02d': '⛅', '02n': '☁️',
      '03d': '☁️', '03n': '☁️',
      '04d': '☁️', '04n': '☁️',
      '09d': '🌧️', '09n': '🌧️',
      '10d': '🌦️', '10n': '🌧️',
      '11d': '⛈️', '11n': '⛈️',
      '13d': '❄️', '13n': '❄️',
      '50d': '🌫️', '50n': '🌫️',
    };
    return iconMap[iconCode] || '🌤️';
  };

  const getDayName = (dateStr) => {
    const days = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
    const date = new Date(dateStr);
    return days[date.getDay()];
  };

  const statCards = [
    {
      title: 'Klienci',
      value: stats.total_clients,
      icon: Users,
      color: 'text-accent',
      bgColor: 'bg-accent/10',
    },
    {
      title: 'Wszystkie projekty',
      value: stats.total_projects,
      icon: Briefcase,
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
    {
      title: 'Aktywne projekty',
      value: stats.active_projects,
      icon: Clock,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Zakończone projekty',
      value: stats.completed_projects,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
  ];

  if (loading) {
    return <div className="text-center py-12 text-muted-foreground">Ładowanie...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gold-gradient">Dashboard</h2>
        <p className="text-muted-foreground mt-1">Przegląd Twojej działalności</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card key={index} className="card-premium">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <p className="text-3xl font-bold text-foreground mt-2">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-full ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Work Hours This Month */}
      <Card className="card-premium">
        <CardHeader>
          <CardTitle className="text-foreground">Godziny pracy w tym miesiącu</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline space-x-2">
            <span className="text-4xl font-bold text-gold-gradient">{stats.total_hours_month}</span>
            <span className="text-xl text-muted-foreground">godzin</span>
          </div>
        </CardContent>
      </Card>

      {/* Simple Chart - Projects Status */}
      <Card className="card-premium">
        <CardHeader>
          <CardTitle className="text-foreground">Status Projektów</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Aktywne</span>
                <span className="text-sm text-muted-foreground">{stats.active_projects} projektów</span>
              </div>
              <div className="h-4 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full glow-gold"
                  style={{ 
                    width: `${stats.total_projects ? (stats.active_projects / stats.total_projects * 100) : 0}%`,
                    background: 'linear-gradient(90deg, #D4AF37, #C6A45E)'
                  }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Zakończone</span>
                <span className="text-sm text-muted-foreground">{stats.completed_projects} projektów</span>
              </div>
              <div className="h-4 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-green-500"
                  style={{ width: `${stats.total_projects ? (stats.completed_projects / stats.total_projects * 100) : 0}%` }}
                ></div>
              </div>
            </div>
            <div className="pt-4 border-t border-border">
              <div className="text-center">
                <p className="text-2xl font-bold text-gold-gradient">{stats.total_projects}</p>
                <p className="text-sm text-muted-foreground">Wszystkich projektów</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Weather Forecast 7 Days - Premium */}
      <Card className="card-premium glow-gold-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Cloud className="h-6 w-6 text-accent" />
            Prognoza pogody na 7 dni
          </CardTitle>
        </CardHeader>
        <CardContent>
          {weatherLoading ? (
            <div className="text-center py-8 text-muted-foreground">Ładowanie pogody...</div>
          ) : weather ? (
            <div className="space-y-6">
              {/* Current Weather */}
              <div className="bg-gradient-to-br from-accent/20 to-primary/10 p-6 rounded-xl border border-primary/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Teraz</p>
                    <p className="text-5xl font-bold text-gold-gradient">{weather.current.temp}°C</p>
                    <p className="text-lg text-foreground mt-2">{weather.current.description}</p>
                    <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Droplets className="h-4 w-4" />
                        {weather.current.humidity}%
                      </span>
                      <span className="flex items-center gap-1">
                        <Wind className="h-4 w-4" />
                        {weather.current.wind_speed} m/s
                      </span>
                    </div>
                  </div>
                  <div className="text-7xl">
                    {getWeatherIcon(weather.current.icon)}
                  </div>
                </div>
              </div>

              {/* 7-Day Forecast */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                {weather.daily.map((day, idx) => (
                  <div key={idx} className="bg-muted/30 p-4 rounded-lg border border-border hover:border-primary/50 transition-all text-center">
                    <p className="text-xs font-medium text-muted-foreground mb-2">
                      {idx === 0 ? 'Dziś' : getDayName(day.date).slice(0, 3)}
                    </p>
                    <div className="text-4xl my-2">
                      {getWeatherIcon(day.icon)}
                    </div>
                    <p className="text-sm font-bold text-foreground">
                      {day.temp_max}° / {day.temp_min}°
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {day.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Cloud className="h-12 w-12 mx-auto mb-3 text-muted" />
              <p>Nie udało się wczytać pogody</p>
              <p className="text-xs mt-2">Dodaj klucz API OpenWeather do backend/.env</p>
            </div>
          )}

      {/* AI Voice Assistant + Job Ads */}
      <div className="grid grid-cols-1 gap-6">
        <div className="card-premium p-6">
          <h3 className="text-xl font-semibold text-foreground mb-2">Asystent głosowy</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Powiedz lub napisz: „Zrób ogłoszenie o pracownika…” albo „Zapisz, że minikoparka dziś zarobiła…”.
          </p>
          <VoiceChatPanel userId="demo-user-001" onJobAd={() => {}} />
        </div>
        <div className="card-premium p-6">
          <h3 className="text-xl font-semibold text-foreground mb-2">Ogłoszenia</h3>
          <JobAds />
        </div>
      </div>

        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;

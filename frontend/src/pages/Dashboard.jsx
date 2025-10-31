import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Briefcase, CheckCircle, Clock, Cloud, Droplets, Wind } from 'lucide-react';
import { projectsApi } from '../api/api';
import axios from 'axios';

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
    </div>
  );
};

export default Dashboard;

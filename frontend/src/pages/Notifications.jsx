import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Bell, Check, Trash2, AlertCircle, Info, AlertTriangle, ExternalLink, Package, MapPin, Truck, CheckCircle, Clock, RefreshCcw } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, unread, read
  const [packageFilter, setPackageFilter] = useState('all'); // all, in_transit, ready_for_pickup, delivered
  const [activeTab, setActiveTab] = useState('packages'); // packages or general
  const [scanning, setScanning] = useState(false);

  // Hardcoded user email - w przyszłości można pobrać z contextu użytkownika
  const userEmail = 'test@elektron.pl';

  useEffect(() => {
    loadData();
    // Auto-refresh co 2 minuty
    const interval = setInterval(loadData, 120000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    await Promise.all([loadNotifications(), loadPackages()]);
  };

  const loadNotifications = async () => {
    try {
      const response = await axios.get(`${API}/api/notifications`);
      setNotifications(response.data);
    } catch (error) {
      console.error('Błąd ładowania powiadomień:', error);
    }
  };

  const loadPackages = async () => {
    try {
      const response = await axios.get(`${API}/api/packages?user_email=${userEmail}`);
      setPackages(response.data.packages || []);
    } catch (error) {
      console.error('Błąd ładowania przesyłek:', error);
    } finally {
      setLoading(false);
    }
  };

  const scanEmails = async () => {
    setScanning(true);
    try {
      // Get first mail account
      const accountsResponse = await axios.get(`${API}/api/mail/accounts`);
      if (accountsResponse.data.length === 0) {
        toast.error('Brak kont pocztowych. Dodaj konto w zakładce Poczta.');
        return;
      }

      const firstAccount = accountsResponse.data[0];
      
      const response = await axios.post(`${API}/api/packages/scan-emails`, null, {
        params: {
          user_email: userEmail,
          mail_account_id: firstAccount.id
        }
      });

      if (response.data.success) {
        toast.success(`Znaleziono ${response.data.packages_found} nowych przesyłek!`);
        loadPackages();
      } else {
        toast.warning(`Skanowanie zakończone z błędami: ${response.data.errors.join(', ')}`);
      }
    } catch (error) {
      console.error('Błąd skanowania emaili:', error);
      toast.error('Nie udało się przeskanować emaili');
    } finally {
      setScanning(false);
    }
  };

  const deletePackage = async (packageId) => {
    try {
      await axios.delete(`${API}/api/packages/${packageId}?user_email=${userEmail}`);
      toast.success('Przesyłka usunięta');
      loadPackages();
    } catch (error) {
      toast.error('Nie udało się usunąć przesyłki');
    }
  };

  const markAsRead = async (id) => {
    try {
      await axios.put(`${API}/api/notifications/${id}/read`);
      loadNotifications();
    } catch (error) {
      toast.error('Nie udało się oznaczyć jako przeczytane');
    }
  };

  const deleteNotification = async (id) => {
    try {
      await axios.delete(`${API}/api/notifications/${id}`);
      toast.success('Powiadomienie usunięte');
      loadNotifications();
    } catch (error) {
      toast.error('Nie udało się usunąć powiadomienia');
    }
  };

  const deleteAllNotifications = async () => {
    if (!window.confirm('Usunąć wszystkie powiadomienia?')) return;
    
    try {
      await axios.delete(`${API}/api/notifications/all`);
      toast.success('Wszystkie powiadomienia usunięte');
      loadNotifications();
    } catch (error) {
      toast.error('Nie udało się usunąć powiadomień');
    }
  };

  const getStatusBadge = (status) => {
    const configs = {
      order_placed: { color: 'bg-blue-100 text-blue-800', label: 'Zamówienie złożone', icon: Clock },
      package_sent: { color: 'bg-indigo-100 text-indigo-800', label: 'Nadana', icon: Truck },
      in_transit: { color: 'bg-yellow-100 text-yellow-800', label: 'W drodze', icon: Truck },
      out_for_delivery: { color: 'bg-orange-100 text-orange-800', label: 'W doręczeniu', icon: Truck },
      ready_for_pickup: { color: 'bg-green-100 text-green-800', label: 'Gotowa do odbioru', icon: MapPin },
      delivered: { color: 'bg-gray-100 text-gray-800', label: 'Dostarczona', icon: CheckCircle },
      returned: { color: 'bg-red-100 text-red-800', label: 'Zwrócona', icon: AlertCircle },
      unknown: { color: 'bg-gray-100 text-gray-600', label: 'Status nieznany', icon: Info }
    };
    
    const config = configs[status] || configs.unknown;
    const Icon = config.icon;
    
    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getCarrierName = (carrier) => {
    const carriers = {
      allegro: 'Allegro',
      inpost: 'InPost',
      dpd: 'DPD',
      dhl: 'DHL',
      ups: 'UPS',
      pocztex: 'Poczta Polska',
      other: 'Inne'
    };
    return carriers[carrier] || carrier;
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high':
        return <AlertCircle className="h-5 w-5 text-red-600" />;
      case 'medium':
        return <AlertTriangle className="h-5 w-5 text-orange-600" />;
      default:
        return <Info className="h-5 w-5 text-blue-600" />;
    }
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-orange-100 text-orange-800',
      low: 'bg-blue-100 text-blue-800',
    };
    const labels = {
      high: 'Wysoki',
      medium: 'Średni',
      low: 'Niski',
    };
    return <Badge className={colors[priority]}>{labels[priority]}</Badge>;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Przed chwilą';
    if (diffMins < 60) return `${diffMins} min temu`;
    if (diffHours < 24) return `${diffHours}h temu`;
    if (diffDays < 7) return `${diffDays} dni temu`;
    
    return new Intl.DateTimeFormat('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread') return !n.read;
    if (filter === 'read') return n.read;
    return true;
  });

  const filteredPackages = packages.filter(pkg => {
    if (packageFilter === 'all') return true;
    return pkg.status === packageFilter;
  });

  const unreadCount = notifications.filter(n => !n.read).length;
  const readyForPickupCount = packages.filter(p => p.status === 'ready_for_pickup').length;

  if (loading) {
    return <div className="text-center py-12">Ładowanie...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Bell className="h-8 w-8 text-purple-600" />
            Centrum Powiadomień
            {(unreadCount > 0 || readyForPickupCount > 0) && (
              <Badge className="bg-red-600 text-white">
                {unreadCount + readyForPickupCount}
              </Badge>
            )}
          </h2>
          <p className="text-gray-600 mt-1">Powiadomienia i śledzenie przesyłek</p>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="packages" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Przesyłki ({packages.length})
            {readyForPickupCount > 0 && (
              <Badge className="bg-green-600 text-white ml-1">{readyForPickupCount}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Ogólne ({notifications.length})
            {unreadCount > 0 && (
              <Badge className="bg-red-600 text-white ml-1">{unreadCount}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* PACKAGES TAB */}
        <TabsContent value="packages" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              <Button 
                onClick={scanEmails} 
                disabled={scanning}
                className="bg-purple-600 hover:bg-purple-700"
              >
                <RefreshCcw className={`h-4 w-4 mr-2 ${scanning ? 'animate-spin' : ''}`} />
                {scanning ? 'Skanowanie...' : 'Skanuj emaile'}
              </Button>
              <Button onClick={loadPackages} variant="outline">
                <RefreshCcw className="h-4 w-4 mr-2" />
                Odśwież
              </Button>
            </div>
          </div>

          {/* Package Filters */}
          <Tabs value={packageFilter} onValueChange={setPackageFilter} className="w-full">
            <TabsList>
              <TabsTrigger value="all">
                Wszystkie ({packages.length})
              </TabsTrigger>
              <TabsTrigger value="in_transit">
                W drodze ({packages.filter(p => p.status === 'in_transit').length})
              </TabsTrigger>
              <TabsTrigger value="ready_for_pickup">
                Do odbioru ({packages.filter(p => p.status === 'ready_for_pickup').length})
              </TabsTrigger>
              <TabsTrigger value="delivered">
                Dostarczone ({packages.filter(p => p.status === 'delivered').length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={packageFilter} className="mt-6">
              {filteredPackages.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <Package className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600 text-lg mb-2">Brak przesyłek</p>
                    <p className="text-gray-500 text-sm mb-4">
                      Kliknij "Skanuj emaile" aby automatycznie znaleźć przesyłki z Allegro, InPost, DPD i innych
                    </p>
                    <Button onClick={scanEmails} disabled={scanning} className="bg-purple-600 hover:bg-purple-700">
                      <RefreshCcw className={`h-4 w-4 mr-2 ${scanning ? 'animate-spin' : ''}`} />
                      {scanning ? 'Skanowanie...' : 'Skanuj emaile teraz'}
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredPackages.map(pkg => (
                    <Card key={pkg.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              <Package className="h-5 w-5 text-purple-600" />
                              <span className="font-semibold">{getCarrierName(pkg.carrier)}</span>
                            </div>
                            <Button
                              onClick={() => deletePackage(pkg.id)}
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700 h-8 w-8 p-0"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>

                          {pkg.shop_name && (
                            <div className="text-sm text-gray-600">
                              Sklep: <span className="font-medium">{pkg.shop_name}</span>
                            </div>
                          )}

                          {getStatusBadge(pkg.status)}

                          <p className="text-sm text-gray-700">{pkg.status_description}</p>

                          {pkg.tracking_number && (
                            <div className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
                              Nr: {pkg.tracking_number}
                            </div>
                          )}

                          {pkg.parcel_locker_code && (
                            <div className="flex items-center gap-2 bg-green-50 p-2 rounded">
                              <MapPin className="h-4 w-4 text-green-600" />
                              <span className="text-sm font-semibold text-green-700">
                                Paczkomat: {pkg.parcel_locker_code}
                              </span>
                            </div>
                          )}

                          {pkg.tracking_url && (
                            <Button
                              onClick={() => window.open(pkg.tracking_url, '_blank')}
                              variant="outline"
                              size="sm"
                              className="w-full"
                            >
                              <ExternalLink className="h-4 w-4 mr-2" />
                              Śledź przesyłkę
                            </Button>
                          )}

                          <div className="text-xs text-gray-500 text-right">
                            {formatDate(pkg.updated_at)}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* GENERAL NOTIFICATIONS TAB */}
        <TabsContent value="general" className="space-y-4">
          <div className="flex justify-end">
            {notifications.length > 0 && (
              <Button onClick={deleteAllNotifications} variant="outline" className="text-red-600">
                <Trash2 className="h-4 w-4 mr-2" />
                Usuń wszystkie
              </Button>
            )}
          </div>

          {/* Webhook Info Card */}
          <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center">
                <ExternalLink className="h-5 w-5 mr-2 text-blue-600" />
                Webhook Endpoint
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-semibold text-gray-700">URL:</label>
                  <code className="block mt-1 p-3 bg-white rounded border text-sm">
                    POST {API}/api/notifications
                  </code>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700">Przykład JSON:</label>
                  <pre className="block mt-1 p-3 bg-white rounded border text-xs overflow-x-auto">
{`{
  "title": "Nowe zamówienie",
  "message": "Klient Jan Kowalski złożył zamówienie",
  "source": "Sklep Online",
  "priority": "high"
}`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notification Filters */}
          <Tabs value={filter} onValueChange={setFilter} className="w-full">
            <TabsList>
              <TabsTrigger value="all">
                Wszystkie ({notifications.length})
              </TabsTrigger>
              <TabsTrigger value="unread">
                Nieprzeczytane ({unreadCount})
              </TabsTrigger>
              <TabsTrigger value="read">
                Przeczytane ({notifications.length - unreadCount})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={filter} className="mt-6">
              {filteredNotifications.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <Bell className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600 text-lg mb-2">Brak powiadomień</p>
                    <p className="text-gray-500 text-sm">
                      {filter === 'unread' && 'Wszystkie powiadomienia są przeczytane'}
                      {filter === 'read' && 'Brak przeczytanych powiadomień'}
                      {filter === 'all' && 'Nie masz jeszcze żadnych powiadomień'}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {filteredNotifications.map(notification => (
                    <Card key={notification.id} className={`hover:shadow-lg transition-shadow ${notification.read ? 'bg-gray-50' : 'bg-white border-2 border-purple-200'}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="mt-1">
                            {getPriorityIcon(notification.priority)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-semibold text-lg">{notification.title}</h3>
                                  {!notification.read && (
                                    <Badge className="bg-purple-600 text-white text-xs">NOWE</Badge>
                                  )}
                                </div>
                                <p className="text-gray-700">{notification.message}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <span className="font-medium">Źródło:</span> {notification.source}
                              </span>
                              <span>•</span>
                              {getPriorityBadge(notification.priority)}
                              <span>•</span>
                              <span>{formatDate(notification.created_at)}</span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {!notification.read && (
                              <Button
                                onClick={() => markAsRead(notification.id)}
                                variant="outline"
                                size="sm"
                                title="Oznacz jako przeczytane"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              onClick={() => deleteNotification(notification.id)}
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700"
                              title="Usuń"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Notifications;

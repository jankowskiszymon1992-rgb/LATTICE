import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Fence, Camera, Lightbulb, Activity, Settings } from 'lucide-react';

const Home = () => {
  const [activeTab, setActiveTab] = useState('gates');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Dom</h2>
        <p className="text-muted-foreground mt-1">Sterowanie i podgląd urządzeń domowych</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="gates" className="flex items-center gap-2"><Fence className="h-4 w-4" /> Bramy</TabsTrigger>
          <TabsTrigger value="cameras" className="flex items-center gap-2"><Camera className="h-4 w-4" /> Kamery</TabsTrigger>
          <TabsTrigger value="lights" className="flex items-center gap-2"><Lightbulb className="h-4 w-4" /> Światła</TabsTrigger>
          <TabsTrigger value="sensors" className="flex items-center gap-2"><Activity className="h-4 w-4" /> Czujniki</TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2"><Settings className="h-4 w-4" /> Ustawienia</TabsTrigger>
        </TabsList>

        <TabsContent value="gates">
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Bramy (Supla Zamel)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-muted-foreground">Tu dodamy przyciski otwórz / zatrzymaj / zamknij oraz konfigurację łącza (Direct Links lub Supla Cloud API).</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-border bg-card">
                  <div className="font-semibold text-foreground">Brama wjazdowa</div>
                  <div className="text-sm text-muted-foreground">Przyciski sterowania pojawią się po integracji</div>
                </div>
                <div className="p-4 rounded-lg border border-border bg-card">
                  <div className="font-semibold text-foreground">Brama garażowa</div>
                  <div className="text-sm text-muted-foreground">Przyciski sterowania pojawią się po integracji</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cameras">
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Kamery (DMSS / Dahua)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-muted-foreground">Tu dodamy podgląd snapshot/MJPEG (MVP), a docelowo HLS/WebRTC.
              Backend będzie pełnił rolę proxy – przeglądarka nie zobaczy haseł.</div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lights">
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Światła</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-muted-foreground">Placeholder – sterowanie światłem dodamy po integracji.</div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sensors">
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Czujniki</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-muted-foreground">Placeholder – temperatury, wilgotność, ruch, kontaktrony itd.</div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Ustawienia</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-muted-foreground">Tu skonfigurujemy integracje: Supla (Direct Links lub Cloud API), kamery/NVR (adres, kanał, hasło – przechowywane w backendzie).</div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Home;

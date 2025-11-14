import { Alert, AlertDescription } from '@/components/ui/alert';

const ElectricalTips = () => {
  return (
    <div className="space-y-3">
      <Alert className="bg-card border-border rounded-lg"
        <AlertDescription className="text-xs text-foreground">
          <p className="font-semibold mb-1 text-foreground">Przekroje:</p>
          <p className="text-foreground">1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95 mm²</p>
        </AlertDescription>
      </Alert>
      
      <Alert className="bg-card border-border rounded-lg">
        <AlertDescription className="text-xs text-foreground">
          <p className="font-semibold mb-1 text-foreground">Bezpieczniki:</p>
          <p className="text-foreground">6, 10, 13, 16, 20, 25, 32, 40, 50, 63 A</p>
        </AlertDescription>
      </Alert>

      <Alert className="bg-card border-border rounded-lg">
        <AlertDescription className="text-xs text-foreground">
          <p className="font-semibold mb-1 text-foreground">Spadek U:</p>
          <p className="text-foreground">Oświetlenie: max 3%</p>
          <p className="text-foreground">Inne: max 5%</p>
        </AlertDescription>
      </Alert>

      <Alert className="bg-card border-border rounded-lg">
        <AlertDescription className="text-xs text-foreground">
          <p className="font-semibold mb-1 text-foreground">Obciążenia:</p>
          <p className="text-foreground">Gniazdko: 16A</p>
          <p className="text-foreground">Kuchenka: 32A</p>
          <p className="text-foreground">Bojler: 16A</p>
        </AlertDescription>
      </Alert>

      <Alert className="bg-card border-border rounded-lg">
        <AlertDescription className="text-xs text-foreground">
          <p className="font-bold mb-1">Kolory:</p>
          <p>L: Brąz/Czarny</p>
          <p>N: Niebieski</p>
          <p>PE: Żółto-zielony</p>
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default ElectricalTips;
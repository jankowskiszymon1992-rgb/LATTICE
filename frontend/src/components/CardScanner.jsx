import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Camera, SwitchCamera, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import Tesseract from 'tesseract.js';

const CardScanner = ({ isOpen, onClose, onScan, title = "Skanuj Wizytówkę" }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // 'user' = front, 'environment' = back
  const [processing, setProcessing] = useState(false);

  const startCamera = async (mode = facingMode) => {
    try {
      // Stop previous stream
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
        setStream(newStream);
      }
    } catch (error) {
      console.error('Camera error:', error);
      toast.error('Nie udało się uruchomić kamery');
    }
  };

  const switchCamera = () => {
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newMode);
    startCamera(newMode);
  };

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setProcessing(true);
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    try {
      // Convert to blob
      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, 'image/png', 0.95);
      });

      toast.info('Rozpoznaję tekst... To może potrwać 15-30 sekund');

      // OCR using Tesseract
      const result = await Tesseract.recognize(blob, 'pol+eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
          }
        }
      });

      const text = result.data.text;
      console.log('📄 OCR Result:', text);

      if (!text || text.trim().length < 5) {
        toast.error('Nie rozpoznano tekstu. Spróbuj lepszego zdjęcia.');
        setProcessing(false);
        return;
      }

      // Parse business card
      const cardData = parseBusinessCard(text);
      
      console.log('📇 Parsed data:', cardData);

      if (cardData.name || cardData.phone || cardData.email) {
        toast.success(`✅ Znaleziono: ${cardData.name || cardData.phone || cardData.email}`);
        onScan(cardData);
        handleClose();
      } else {
        // Fallback - zapisz wszystko w notatkach
        toast.warning('Nie znaleziono struktury. Zapisuję cały tekst w notatkach.');
        onScan({ notes: text });
        handleClose();
      }
    } catch (error) {
      console.error('❌ OCR error:', error);
      toast.error(`Błąd OCR: ${error.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const parseBusinessCard = (text) => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const data = {
      name: '',
      phone: '',
      email: '',
      address: '',
      notes: text
    };

    console.log('📋 Linie tekstu:', lines);

    // Extract phone (PL formats: +48, 48, 0048, space/dash separated)
    const phoneRegex = /(\+?48|0048)?\s*\(?\d{2,3}\)?\s*\d{3}[-\s]?\d{2,3}[-\s]?\d{2,3}|\d{9}/g;
    const phones = text.match(phoneRegex);
    if (phones && phones.length > 0) {
      data.phone = phones[0].replace(/[\s\-\(\)]/g, '');
      console.log('📞 Phone found:', data.phone);
    }

    // Extract email
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
    const emails = text.match(emailRegex);
    if (emails && emails.length > 0) {
      data.email = emails[0].toLowerCase();
      console.log('📧 Email found:', data.email);
    }

    // Extract name (first line with capital letters, or line with both first and last name)
    for (let line of lines) {
      if (line.length > 3 && line.length < 50) {
        // Check if line has capital letter and space (name format)
        if (/^[A-ZŁŚĆŻŹ][a-złśćżźąęó]+\s+[A-ZŁŚĆŻŹ][a-złśćżźąęó]+/i.test(line)) {
          data.name = line;
          console.log('📛 Name found:', data.name);
          break;
        }
      }
    }

    // Fallback for name: first meaningful line
    if (!data.name && lines.length > 0) {
      data.name = lines[0];
      console.log('📛 Name (fallback):', data.name);
    }

    return data;
  };

  const handleClose = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setProcessing(false);
    onClose();
  };

  const handleOpen = () => {
    if (isOpen) {
      startCamera();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (open) {
        handleOpen();
      } else {
        handleClose();
      }
    }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            {title}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="relative bg-black rounded-lg overflow-hidden" style={{ minHeight: '400px' }}>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full"
              style={{ minHeight: '400px' }}
            />
            <canvas ref={canvasRef} className="hidden" />
            
            {/* Camera switch button */}
            <Button
              onClick={switchCamera}
              variant="secondary"
              size="sm"
              className="absolute top-4 right-4"
              disabled={processing}
              title="Przełącz kamerę (przód/tył)"
            >
              <SwitchCamera className="h-5 w-5" />
            </Button>

            {/* Processing overlay */}
            {processing && (
              <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center">
                <div className="text-center text-white">
                  <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4" />
                  <p className="text-lg">Odczytuję wizytówkę...</p>
                  <p className="text-sm opacity-80">To może potrwać 15-30 sekund</p>
                  <p className="text-xs opacity-60 mt-2">Pierwsze użycie może trwać dłużej</p>
                </div>
              </div>
            )}
          </div>

          <div className="text-sm text-gray-600 text-center space-y-1">
            <p>📸 Skieruj kamerę na wizytówkę i zrób zdjęcie</p>
            <p className="text-xs">💡 Wskazówka: Dobre oświetlenie + wizytówka prosto = lepszy wynik</p>
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={capturePhoto} 
              className="flex-1 bg-purple-600 hover:bg-purple-700"
              disabled={processing}
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Przetwarzam...
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4 mr-2" />
                  Zrób Zdjęcie
                </>
              )}
            </Button>
            <Button onClick={handleClose} variant="outline" disabled={processing}>
              <X className="h-4 w-4 mr-2" />
              Zamknij
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CardScanner;

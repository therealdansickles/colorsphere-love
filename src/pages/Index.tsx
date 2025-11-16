export default function Index() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-foreground">Colorsphere</h1>
          <p className="text-muted-foreground">Cipher Minting Platform</p>
        </div>
        
        <div className="space-y-4">
          <a 
            href="/mint"
            className="inline-block px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
          >
            Mint Your Cipher
          </a>
          
          <p className="text-sm text-muted-foreground">
            ✓ App is rendering correctly
          </p>
        </div>
      </div>
    </main>
  );
}


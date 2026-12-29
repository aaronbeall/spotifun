#!/bin/bash

echo "🎵 Spotifun Development Environment Setup"
echo "=========================================="
echo ""

# Check if .env.local exists
if [ -f ".env.local" ]; then
    echo "✅ Environment file (.env.local) found"

    if grep -q "^METABRAINZ_CLIENT_ID=.\+" .env.local && ! grep -q "^METABRAINZ_CLIENT_ID=your_metabrainz_client_id_here" .env.local; then
        echo "✅ MetaBrainz Client ID configured"
    else
        echo "❌ MetaBrainz Client ID not found"
    fi

    if grep -q "^METABRAINZ_CLIENT_SECRET=.\+" .env.local && ! grep -q "^METABRAINZ_CLIENT_SECRET=your_metabrainz_client_secret_here" .env.local; then
        echo "✅ MetaBrainz Client Secret configured"
    else
        echo "❌ MetaBrainz Client Secret not found"
    fi

    if grep -q "^METABRAINZ_REDIRECT_URI=.\+" .env.local; then
        echo "✅ MetaBrainz Redirect URI configured"
    else
        echo "❌ MetaBrainz Redirect URI not found"
    fi
else
    echo "❌ Environment file (.env.local) not found"
fi

echo ""
echo "🌐 Server Status:"
if curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 | grep -q "200"; then
    echo "✅ Development server is running on http://localhost:3000"
else
    echo "❌ Development server is not responding"
fi

echo ""
echo "📋 Next Steps:"
echo "1. Visit http://localhost:3000"
echo "2. Click 'Connect with ListenBrainz'"
echo "3. Authorize the app with your ListenBrainz account"
echo "4. Explore your music analytics!"
echo ""
echo "🎉 Ready to discover your music story!"

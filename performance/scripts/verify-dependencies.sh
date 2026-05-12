#!/bin/bash
# Script de verificación de dependencias para pruebas k6

echo "╔════════════════════════════════════════════════════════════╗"
echo "║        VERIFICACIÓN DE DEPENDENCIAS - K6 TESTS            ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

ERRORS=0

# Verifica Node.js
echo "Verificando Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo "✓ Node.js $NODE_VERSION"
else
    echo "✗ Node.js NO INSTALADO"
    echo "  Instale desde: https://nodejs.org/"
    ERRORS=$((ERRORS + 1))
fi

# Verifica npm
echo "Verificando npm..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo "✓ npm $NPM_VERSION"
else
    echo "✗ npm NO INSTALADO"
    ERRORS=$((ERRORS + 1))
fi

# Verifica k6
echo "Verificando k6..."
if command -v k6 &> /dev/null; then
    K6_VERSION=$(k6 version | head -1)
    echo "✓ k6: $K6_VERSION"
else
    echo "✗ k6 NO INSTALADO"
    echo "  Instale con: npm install -g k6"
    ERRORS=$((ERRORS + 1))
fi

echo ""

if [ $ERRORS -eq 0 ]; then
    echo "╔════════════════════════════════════════════════════════════╗"
    echo "║       ✓ TODAS LAS DEPENDENCIAS ESTÁN INSTALADAS           ║"
    echo "╚════════════════════════════════════════════════════════════╝"
    exit 0
else
    echo "╔════════════════════════════════════════════════════════════╗"
    echo "║  ✗ FALTAN $ERRORS DEPENDENCIAS. INSTALE ANTES DE CONTINUAR ║"
    echo "╚════════════════════════════════════════════════════════════╝"
    exit 1
fi

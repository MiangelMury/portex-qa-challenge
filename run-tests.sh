#!/bin/bash
# Cheat sheet interactivo para ejecutar tests

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Portex QA Challenge - Newman CLI    ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Verificar si newman está instalado
if ! command -v newman &> /dev/null; then
    echo -e "${YELLOW}⚠️  Newman no está instalado${NC}"
    echo "Instalando Newman..."
    npm install -g newman
fi

echo -e "${GREEN}✓ Newman listo${NC}\n"

# Menú interactivo
echo "Selecciona una opción:"
echo "1) Ejecutar ambas colecciones (requiere credenciales)"
echo "2) Solo Bootstrap"
echo "3) Solo Functional Base"
echo "4) Ver resultados"
echo "5) Limpiar resultados"
echo ""
read -p "Opción (1-5): " option

case $option in
    1)
        read -p "Ingresa client_id: " client_id
        read -s -p "Ingresa client_secret: " client_secret
        echo ""
        
        # Bootstrap
        echo -e "\n${BLUE}▶ Ejecutando Bootstrap...${NC}"
        newman run "functional/collections/Portex Bootstrap.postman_collection.json" \
          -e "functional/collections/Portex Bootstrap QA.postman_environment.json" \
          --env-var "clientId=$client_id" \
          --env-var "clientSecret=$client_secret" \
          --reporters cli,json \
          --reporter-json-export "reports/newman-results/bootstrap-results.json"
        
        # Functional
        echo -e "\n${BLUE}▶ Ejecutando Functional Base...${NC}"
        newman run "functional/collections/Portex Functional Base.postman_collection.json" \
          -e "functional/collections/Portex Bootstrap QA.postman_environment.json" \
          --env-var "clientId=$client_id" \
          --env-var "clientSecret=$client_secret" \
          --reporters cli,json \
          --reporter-json-export "reports/newman-results/functional-results.json"
        
        echo -e "\n${GREEN}✓ Pruebas completadas${NC}"
        ;;
    2)
        read -p "Ingresa client_id: " client_id
        read -s -p "Ingresa client_secret: " client_secret
        echo ""
        
        echo -e "\n${BLUE}▶ Ejecutando Bootstrap...${NC}"
        newman run "functional/collections/Portex Bootstrap.postman_collection.json" \
          -e "functional/collections/Portex Bootstrap QA.postman_environment.json" \
          --env-var "clientId=$client_id" \
          --env-var "clientSecret=$client_secret" \
          --reporters cli,json \
          --reporter-json-export "reports/newman-results/bootstrap-results.json"
        
        echo -e "\n${GREEN}✓ Bootstrap completado${NC}"
        ;;
    3)
        read -p "Ingresa client_id: " client_id
        read -s -p "Ingresa client_secret: " client_secret
        echo ""
        
        echo -e "\n${BLUE}▶ Ejecutando Functional Base...${NC}"
        newman run "functional/collections/Portex Functional Base.postman_collection.json" \
          -e "functional/collections/Portex Bootstrap QA.postman_environment.json" \
          --env-var "clientId=$client_id" \
          --env-var "clientSecret=$client_secret" \
          --reporters cli,json \
          --reporter-json-export "reports/newman-results/functional-results.json"
        
        echo -e "\n${GREEN}✓ Functional Base completado${NC}"
        ;;
    4)
        echo -e "\n${BLUE}Resultados disponibles:${NC}"
        if [ -f "reports/newman-results/bootstrap-results.json" ]; then
            echo -e "${GREEN}✓${NC} Bootstrap: reports/newman-results/bootstrap-results.json"
            jq '.run.stats' reports/newman-results/bootstrap-results.json
        else
            echo -e "${RED}✗${NC} Bootstrap no disponible"
        fi
        
        if [ -f "reports/newman-results/functional-results.json" ]; then
            echo -e "${GREEN}✓${NC} Functional: reports/newman-results/functional-results.json"
            jq '.run.stats' reports/newman-results/functional-results.json
        else
            echo -e "${RED}✗${NC} Functional no disponible"
        fi
        ;;
    5)
        echo -e "\n${YELLOW}Limpiando resultados...${NC}"
        rm -rf reports/newman-results/*
        echo -e "${GREEN}✓ Resultados eliminados${NC}"
        ;;
    *)
        echo -e "${RED}Opción inválida${NC}"
        ;;
esac

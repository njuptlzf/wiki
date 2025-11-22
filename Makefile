# Makefile for Wiki.js SQLite Setup and Startup

.PHONY: help start-sqlite setup-sqlite clean-sqlite

# Default target
help:
	@echo "Available targets:"
	@echo "  start-sqlite    - Start Wiki.js with SQLite database (development mode with hot reload)"
	@echo "  setup-sqlite    - Setup SQLite database configuration"
	@echo "  create-dirs     - Create necessary directories and files"
	@echo "  clean-sqlite    - Clean SQLite database and reset configuration"
	@echo "  reset-sqlite    - Reset SQLite database (use when migration errors occur)"
	@echo "  check-deps      - Check and install npm dependencies if needed"
	@echo "  install-deps    - Force install npm dependencies (resolve conflicts)"
	@echo "  debug-startup   - Debug startup issues and show diagnostic information"
	@echo "  kill-wiki       - Kill any running Wiki.js processes"
	@echo "  help           - Show this help message"

# Start Wiki.js with SQLite database in development mode
start-sqlite: check-deps setup-sqlite create-dirs
	@echo "Starting Wiki.js with SQLite database in development mode (with hot reload)..."
	@if lsof -i :3000 > /dev/null 2>&1; then \
		echo "✗ Port 3000 is already in use. Please stop the existing service first."; \
		exit 1; \
	fi
	@echo "Starting npm run dev..."
	@npm run dev &
	@echo "Wiki.js development server started in background. PID: $$!"
	@echo "Waiting 60 seconds for service to fully start..."
	@sleep 60
	@echo "Checking if service is running on http://localhost:3000..."
	@timeout=0; \
	while [ $$timeout -lt 30 ]; do \
		if curl -s --max-time 5 http://localhost:3000 > /dev/null 2>&1; then \
			echo "✓ Wiki.js is running at http://localhost:3000 (SQLite mode with hot reload enabled)"; \
			exit 0; \
		fi; \
		echo "Waiting for service to respond... ($$timeout/30)"; \
		sleep 5; \
		timeout=$$((timeout + 1)); \
	done; \
	echo "✗ Service failed to start or is not responding"; \
	echo "  Check the logs above for error messages."; \
	echo "  You may need to run 'make reset-sqlite' to reset the database."; \
	exit 1

# Create necessary directories and files
create-dirs:
	@echo "Creating necessary directories and files..."
	@mkdir -p data assets
	@if [ ! -f "assets/favicon.ico" ]; then \
		cp client/static/favicon.ico assets/ 2>/dev/null || touch assets/favicon.ico; \
	fi
	@echo "✓ Directories and files ready."

# Check if dependencies are installed
check-deps:
	@echo "Checking if dependencies are installed..."
	@if [ ! -d "node_modules" ]; then \
		echo "✗ Dependencies not found. Running npm install with legacy peer deps..."; \
		npm install --legacy-peer-deps; \
	else \
		echo "✓ Dependencies are installed."; \
	fi

# Force install dependencies (useful when there are dependency conflicts)
install-deps:
	@echo "Force installing dependencies with legacy peer deps..."
	@npm install --legacy-peer-deps

# Debug startup issues
debug-startup:
	@echo "=== Wiki.js Startup Debug ==="
	@echo "1. Checking if npm processes are running..."
	@ps aux | grep -E "(npm|node)" | grep -v grep || echo "No npm/node processes found"
	@echo ""
	@echo "2. Checking port 3000 usage..."
	@lsof -i :3000 2>/dev/null || echo "Port 3000 is free"
	@echo ""
	@echo "3. Checking configuration..."
	@if [ -f "config.yml" ]; then \
		echo "Config file exists:"; \
		grep -E "(port|type|storage)" config.yml || echo "Config sections not found"; \
	else \
		echo "Config file missing!"; \
	fi
	@echo ""
	@echo "4. Testing manual start (this will show errors)..."
	@echo "Running: npm run dev (timeout 10s)..."
	@timeout 10s npm run dev 2>&1 | head -20 || echo "Command failed or timed out"

# Kill any running Wiki.js processes
# 停止端口为3000的服务
kill-wiki:
	@echo "Killing any running Wiki.js processes..."
	@fuser -k 3000/tcp || echo "No process found on port 3000"
	@echo "Cleanup complete."

# Setup SQLite configuration
setup-sqlite:
	@echo "Setting up SQLite database configuration..."
	@if [ ! -f "config.yml" ]; then \
		cp config.sample.yml config.yml; \
	fi
	@if ! grep -q "type: sqlite" config.yml; then \
		sed -i 's/type: postgres/type: sqlite/' config.yml; \
	fi
	@if ! grep -q "storage:.*\.sqlite" config.yml; then \
		sed -i '/type: sqlite/a\  storage: ./data/wiki.sqlite' config.yml; \
	fi
	@echo "SQLite configuration ready."

# Clean SQLite database and reset configuration
clean-sqlite:
	@echo "Cleaning SQLite database and resetting configuration..."
	@if [ -f "./data/wiki.sqlite" ]; then \
		rm -f ./data/wiki.sqlite; \
		echo "SQLite database removed."; \
	fi
	@if [ -f "config.yml" ]; then \
		cp config.sample.yml config.yml; \
		echo "Configuration reset to sample."; \
	fi

# Reset SQLite database (useful when migration files are missing)
reset-sqlite:
	@echo "Resetting SQLite database due to migration issues..."
	@if [ -f "./data/wiki.sqlite" ]; then \
		rm -f ./data/wiki.sqlite; \
		echo "SQLite database removed."; \
	fi
	@echo "Database reset complete. Run 'make start-sqlite' to start fresh."

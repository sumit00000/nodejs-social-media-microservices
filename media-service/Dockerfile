# Use the official Node.js 21 image with Alpine as the base
FROM node:21-alpine

# Set working directory
WORKDIR /usr/src/app

# Copy package.json and package-lock.json (if available)
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy application source code
COPY . .

# Expose the application port
EXPOSE 3003

# Start the application
CMD ["node", "src/server.js"]
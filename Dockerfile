FROM node:24.24.0-bookworm-slim
# Existing local extraction tools: PDF text and English OCR; ClamAV is not
# installed in the 512MB free pilot. Real documents and real funds are prohibited.
RUN apt-get update && apt-get install -y --no-install-recommends python3 poppler-utils tesseract-ocr tesseract-ocr-eng && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --chown=node:node skillmatch/ ./skillmatch/
USER node
ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000
CMD ["node", "skillmatch/server.mjs"]


const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const path = require('path');

/**
 * Encodes a video from a directory of image frames.
 *
 * @param {string} inputDir - The directory containing the input image frames.
 * @param {string} outputFile - The path to the output video file.
 * @param {number} fps - The frame rate of the output video.
 * @returns {Promise<void>} - A promise that resolves when the video has been encoded.
 */
const encodeVideo = (inputDir, outputFile, fps) => {
  return new Promise((resolve, reject) => {
    ffmpeg(`${inputDir}/frame-%05d.png`)
      .inputFPS(fps)
      .output(outputFile)
      .on('end', resolve)
      .on('error', reject)
      .run();
  });
};

/**
 * Saves an array of base64 encoded image frames to a directory.
 *
 * @param {string[]} framesArray - An array of base64 encoded image frames.
 * @param {string} outputDir - The directory to save the frames to.
 * @returns {Promise<void>} - A promise that resolves when all frames have been saved.
 */
const renderFrames = async (framesArray, outputDir) => {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  for (let i = 0; i < framesArray.length; i++) {
    const framePath = path.join(outputDir, `frame-${String(i).padStart(5, '0')}.png`);
    const data = framesArray[i].replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(framePath, data, 'base64');
  }
};

module.exports = { encodeVideo, renderFrames };

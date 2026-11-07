const fs = require('fs');

let code = fs.readFileSync('lobby3d.js', 'utf8');

// 1. Update this.floorColor, this.ceilingColor, this.wallColor
code = code.replace(
  /this\.floorColor\s*=\s*'#F1FAEE';\s*\r?\n\s*this\.ceilingColor\s*=\s*'#FAEDCD';\s*\r?\n\s*this\.wallColor\s*=\s*'#F8F3F0';/,
  `this.floorColor = (this.options && this.options.floorColor) || '#232832';\r\n    this.ceilingColor = (this.options && this.options.ceilingColor) || '#1F242C';\r\n    this.wallColor = (this.options && this.options.wallColor) || '#2D3440';`
);

// 2. Update setupLighting
const lightingOld = `    // Ambient illumination\r\n    this.ambientLight = new AmbientLight(0xffffff, 0.75);\r\n    this.scene.add(this.ambientLight);\r\n\r\n    // Main directional sunlight / reception wash\r\n    this.sunLight = new DirectionalLight(0xfff8ee, 0.45);\r\n    this.sunLight.position.set(3, 4, 12);\r\n    this.scene.add(this.sunLight);\r\n\r\n    // Two White LED Hanging Light fixtures (Led-hangiing-light.jpeg)\r\n    this.lightPendantLeft = new PointLight(0xfff5ea, 0.85, 12);\r\n    this.lightPendantLeft.position.set(-2.5, 3.1, 12.0);\r\n    this.scene.add(this.lightPendantLeft);\r\n\r\n    this.lightPendantRight = new PointLight(0xfff5ea, 0.85, 12);\r\n    this.lightPendantRight.position.set(2.5, 3.1, 12.0);\r\n    this.scene.add(this.lightPendantRight);\r\n\r\n    // Registration Desk Accent Downlight\r\n    this.deskLight = new PointLight(0xffeedd, 0.8, 8);`;

const lightingNew = `    // Ambient illumination (Softened cool-grey fill to eliminate glare & overexposure)\r\n    this.ambientLight = new AmbientLight(0x9cb0c6, 0.35);\r\n    this.scene.add(this.ambientLight);\r\n\r\n    // Main directional sunlight / reception wash (Soft warm key)\r\n    this.sunLight = new DirectionalLight(0xfff2e0, 0.28);\r\n    this.sunLight.position.set(3, 4, 12);\r\n    this.scene.add(this.sunLight);\r\n\r\n    // Two White LED Hanging Light fixtures (Warm focused pendant luminaires)\r\n    this.lightPendantLeft = new PointLight(0xffecd2, 0.55, 10);\r\n    this.lightPendantLeft.position.set(-2.5, 3.1, 12.0);\r\n    this.scene.add(this.lightPendantLeft);\r\n\r\n    this.lightPendantRight = new PointLight(0xffecd2, 0.55, 10);\r\n    this.lightPendantRight.position.set(2.5, 3.1, 12.0);\r\n    this.scene.add(this.lightPendantRight);\r\n\r\n    // Registration Desk Accent Downlight (Focused warm task light)\r\n    this.deskLight = new PointLight(0xffe8cc, 0.55, 6);`;

if (code.includes(lightingOld)) {
  code = code.replace(lightingOld, lightingNew);
} else {
  console.log('lightingOld exact string not matched, attempting regex replace...');
  code = code.replace(/new AmbientLight\(0xffffff,\s*0\.75\)/, 'new AmbientLight(0x9cb0c6, 0.35)')
             .replace(/new DirectionalLight\(0xfff8ee,\s*0\.45\)/, 'new DirectionalLight(0xfff2e0, 0.28)')
             .replace(/this\.lightPendantLeft = new PointLight\(0xfff5ea,\s*0\.85,\s*12\)/, 'this.lightPendantLeft = new PointLight(0xffecd2, 0.55, 10)')
             .replace(/this\.lightPendantRight = new PointLight\(0xfff5ea,\s*0\.85,\s*12\)/, 'this.lightPendantRight = new PointLight(0xffecd2, 0.55, 10)')
             .replace(/this\.deskLight = new PointLight\(0xffeedd,\s*0\.8,\s*8\)/, 'this.deskLight = new PointLight(0xffe8cc, 0.55, 6)');
}

// 3. Update floor material & grid
code = code.replace(
  /this\.floorMaterial = new MeshStandardMaterial\({\s*\r?\n\s*color: 0xF1FAEE,\s*\r?\n\s*roughness: 0\.28,\s*\r?\n\s*metalness: 0\.12\s*\r?\n\s*}\);/,
  `this.floorMaterial = new MeshStandardMaterial({\r\n      color: 0x232832,\r\n      roughness: 0.32,\r\n      metalness: 0.18\r\n    });`
);

code = code.replace(
  /new GridHelper\(12, 10, 0x457B9D, 0xD0D8D6\);/,
  `new GridHelper(12, 10, 0x00D4FF, 0x3D4858);`
);

// 4. Update ceiling material & luminaire diffuser
code = code.replace(
  /this\.ceilingMaterial = new MeshStandardMaterial\({\s*\r?\n\s*color: 0xFAEDCD,\s*\r?\n\s*roughness: 0\.85,\s*\r?\n\s*metalness: 0\.0\s*\r?\n\s*}\);/,
  `this.ceilingMaterial = new MeshStandardMaterial({\r\n      color: 0x1F242C,\r\n      roughness: 0.9,\r\n      metalness: 0.05\r\n    });`
);

code = code.replace(
  /emissiveIntensity:\s*1\.2/,
  `emissiveIntensity: 0.35`
);

// 5. Update wall material
code = code.replace(
  /this\.wallMaterial = new MeshStandardMaterial\({\s*\r?\n\s*color: 0xF8F3F0,\s*\r?\n\s*roughness: 0\.6,\s*\r?\n\s*metalness: 0\.05\s*\r?\n\s*}\);/,
  `this.wallMaterial = new MeshStandardMaterial({\r\n      color: 0x2D3440,\r\n      roughness: 0.75,\r\n      metalness: 0.08\r\n    });`
);

// 6. Update baseboard material
code = code.replace(
  /color: 0x2b2d42,\s*roughness: 0\.4/,
  `color: 0x151920, roughness: 0.3, metalness: 0.5`
);

fs.writeFileSync('lobby3d.js', code, 'utf8');
console.log('Successfully updated lobby3d.js to modern anti-glare aerospace slate aesthetic!');

/* =====================================================================
   Nature 150 — "On the shoulders of giants"
   Interactive co-citation network of Nature's archive.
   Recreation of the BarabasiLab / Mauro Martino visualization.
   ===================================================================== */

var w, h;
w = window.screen.width * window.devicePixelRatio;
h = window.screen.height * window.devicePixelRatio;

var useRand = false;
var randFloat = 0.5;

var raycaster = new THREE.Raycaster();
var mouse = new THREE.Vector2();
var camera, parent, dummy, spriteGroup, scene, renderer, controls, container, particleSystem, spriteInter, controlsVR, editorialmat, editorialmatSelect;

var nodes = {};
var edgelist = [];
var nodeLabels = [];
var nodePositions = [];
var nodeGroups = {};
var nodeSizes = [];
var particles;

var gyroSet = false;
var gyroPresent = false;
var spriteSize = 50;
var mobile;
var camMove = false, spin = false, pulse = true, nodesLoaded = false, linksLoaded = false, lightBoxOn = true, firstClick = false;
var camDest = new THREE.Vector3( -0.019203416626647297, 19240.94769869502, -0.00128069454865480650);

// The 14 top-level disciplines that colour the network
var types = ["Arts","Biology","Biomedical research","Chemistry","Clinical medicine","Earth and space","Engineering and technology","Health","Humanities","Mathematics","Physics","Business and management","Psychology","Social sciences"];

// Colour palette per discipline (matches the original)
var groups = {
  "Arts":0xcccccc,
  "Biology":0xffcf0a,
  "Biomedical research":0x00a7f0,
  "Chemistry":0xe54400,
  "Clinical medicine":0xb20061,
  "Earth and space":0xc3ff33,
  "Engineering and technology":0x4b3ce0,
  "Health":0x85b44d,
  "Humanities":0xd19657,
  "Mathematics":0x938ee0,
  "Physics":0x00bd7e,
  "Business and management":0xb7eac3,
  "Psychology":0x00d3d9,
  "Social sciences":0xca65ca
};

// Editorial "featured" papers — highlighted with a diamond marker
var editSelect = {
  "315207a0":{"title":"Large losses of total ozone in Antarctica reveal seasonal ClOx/NOx interaction", "rt":"ozone"},
  "378355a0":{"title":"A Jupiter-mass companion to a solar-type star", "rt":"jupiter"},
  "359710a0":{"title":"Ordered mesoporous molecular sieves synthesized by a liquid-crystal template mechanism", "rt":"crystal"},
  "171737a0":{"title":"Molecular Structure of Nucleic Acids: A Structure for Deoxyribose Nucleic Acid","rt":"dna"},
  "182064a0":{"title":"Sexually Mature Individuals of Xenopus laevis from the Transplantation of Single Somatic Nuclei","rt":"xenopus"},
  "260799a0":{"title":"Single-channel current recorded from membrane of denervated frog muscle fibres","rt":"frog"}
};

var poi = {};

var instructions = [
  "Each sphere is a paper published in <i>Nature</i>.",
  "Two papers are linked if another cites both of them. The sphere size reflects the number of these co-citations.",
  "Click to explore <i>Nature's</i> co-citation network, and uncover science's perception of how the journal's papers relate to each other.",
  "Touch to explore <i>Nature's</i> co-citation network, and uncover science's perception of how the journal's papers relate to each other.",
  "Rotate your device or touch to explore <i>Nature's</i> co-citation network, and uncover science's perception of how the journal's papers relate to each other."
];

var tabs = Object.keys(editSelect).concat(Object.keys(poi));
var tabCounter = 0;

if(window.innerWidth < 801 || window.innerHeight < 601 || gyroPresent) {
  mobile = "2_m";
} else {
  mobile = "2";
}

// ---- detect gyroscope (mobile device motion) ----
window.addEventListener("devicemotion", function(event){
  if(gyroSet == false){
    if(event.rotationRate && (event.rotationRate.alpha || event.rotationRate.beta || event.rotationRate.gamma )){
      gyroPresent = true;
      gyroSet = true;
      $(".gyro").show();
      $('#toggle-gyro').empty();
      $('#toggle-gyro').append("Device motion on");
      $("#toggle-gyro").show();
      $("#toggle-gyro").css({"display":"inline-block"});
    }
  }
});

intro();

// ---- intro overlay ----
function intro(){
  showBox();
  $("<ul class='intro-cocit'></ul>").appendTo('#lightBox');
  $("<ul class='intro-cocit'></ul>").appendTo('#lightBox');
  $("<ul class='intro-cocit'></ul>").appendTo('#lightBox');
  $("<li>"+instructions[0]+"</li>").hide().appendTo('#lightBox ul:nth-child(1)').delay(1000).fadeIn();
  $("<li><img src='textures/nodes-01.svg' class='journal'/></li>").hide().appendTo('#lightBox ul:nth-child(1)').delay(1000).fadeIn('slow');
  $("<li>"+instructions[1]+"</li>").hide().appendTo('#lightBox ul:nth-child(2)').delay(2000).fadeIn();
  $("<li><img src='textures/network-01.svg' class='journal'/></li>").hide().appendTo('#lightBox ul:nth-child(2)').delay(2000).fadeIn('slow');
  if(gyroPresent){
    $("<li>"+instructions[4]+"</li>").hide().appendTo('#lightBox ul:nth-child(3)').delay(3000).fadeIn();
    $("<li><img src='textures/device-orient.svg' class='journal'/></li>").hide().appendTo('#lightBox ul:nth-child(3)').delay(3000).fadeIn('slow');
  }else{
    if(mobile == "2_m"){
      $("<li>"+instructions[3]+"</li>").hide().appendTo('#lightBox ul:nth-child(3)').delay(3000).fadeIn();
      $("<li><img src='textures/swipe.svg' class='journal'/></li>").hide().appendTo('#lightBox ul:nth-child(3)').delay(3000).fadeIn('slow');
    }else{
      $("<li>"+instructions[2]+"</li>").hide().appendTo('#lightBox ul:nth-child(3)').delay(3000).fadeIn();
      $("<li><img src='textures/mouse-lb.svg' class='journal'/></li>").hide().appendTo('#lightBox ul:nth-child(3)').delay(3000).fadeIn('slow');
    }
  }
  $("<li style='margin-top:20px;'><a href=\"javascript:showBox('controls')\" id='ui' style='font-style: italic;border: 1px #999 solid; padding: 5px; display:inline-block; margin-top: 10px;'>More controls</a></li>").hide().appendTo('#lightBox ul:nth-child(3)').delay(3000).fadeIn();
}

// ---- dismiss lightbox on first interaction ----
window.addEventListener( 'mousedown', onMouseDown, false );
window.addEventListener( 'touchstart', onMouseDown, false );
function onMouseDown(e){
  var elementId = (e.target || e.srcElement).id;
  if(firstClick == false && elementId!="ui"){
    $("#info-parent .collapse").show();
    firstClick = true;
  }
  if(lightBoxOn && elementId!="ui" && elementId!="lightBox"){
    $("#lightBox").fadeOut('slow');
    $("#lightBox").delay(1500).empty();
    lightBoxOn = false;
  }
}

// ---- load node data ----
$.ajax({
  url:'dat/cociteNodes.csv',
  dataType:"text",
  success:function(data,status){
    var tempvalues= data.split('\n');
    for(i=1;i<tempvalues.length-1;i++){
      var tempSplit = tempvalues[i].split(',');
      var tempid = tempSplit[5].trim();
      var deets = {
        "x":parseInt(tempSplit[0],10),
        "y":parseInt(tempSplit[1],10),
        "size":parseFloat(tempSplit[2]),
        "year":tempSplit[3],
        "type":types[parseInt(tempSplit[4],10)],
        "title":tempSplit[6]
      };
      nodes[tempid] = deets;
    }
    if(linksLoaded){
      init();
    }else{
      nodesLoaded = true;
    }
    console.log("nodes loaded: "+Object.keys(nodes).length);
  }
});

// ---- load edge data ----
$.ajax({
  url:'dat/cociteEdges'+mobile+'.csv',
  dataType:"text",
  success:function(data){
    var tempvalues= data.split('\n');
    for(i=1;i<tempvalues.length;i++){
      var tempSplit = tempvalues[i].split(',');
      if(tempSplit[2] != undefined){
        var ppts = [];
        var pts = tempSplit[2].split("|");
        if(pts.length > 1){
          for(p=0;p<pts.length;p++){
            var v3 = pts[p].split(";");
            ppts.push({"x":parseInt(v3[0],10),"y":parseInt(v3[1],10),"z":parseInt(v3[2],10)*2});
          }
        }
        var deets2 = {
          "points": ppts,
          "source":tempSplit[0].trim(),
          "target":tempSplit[1].trim()
        };
        edgelist.push(deets2);
      }
    }
    console.log("edges loaded: "+edgelist.length);
    if(nodesLoaded){
      init();
    }else{
      linksLoaded = true;
    }
  }
});

// ---- initialize scene ----
function init() {
  container = document.getElementById( 'container' );
  camera = new THREE.PerspectiveCamera( 28, window.innerWidth / window.innerHeight, 1, 1000000 );
  if(gyroPresent){
    camera.position.set( 0, 500, -1000 );
  }else{
    camera.position.set( 2700, 2500, -8000 );
  }
  dummy = new THREE.Object3D();
  parent = new THREE.Object3D();

  scene = new THREE.Scene();
  scene.background = new THREE.Color( 0x050507 );

  renderer = new THREE.WebGLRenderer();
  renderer.setPixelRatio( window.devicePixelRatio );
  renderer.setSize( window.innerWidth, window.innerHeight );
  renderer.autoClearColor = true;
  container.appendChild( renderer.domElement );
  window.addEventListener( 'resize', onWindowResize, false );
  window.addEventListener( 'orientationchange', onWindowResize, false );
  raycaster.params.Points.threshold = 10;

  // orbit controls (desktop)
  controls = new THREE.OrbitControls( camera, renderer.domElement );
  controls.enableDamping = false;
  controls.screenSpacePanning = false;
  controls.minDistance = 100;
  controls.maxDistance = 1000000;
  controls.maxPolarAngle = Math.PI/2;

  // device orientation controls (mobile)
  controlsVR = new THREE.DeviceOrientationControls(dummy);

  // build the legend list
  for(t=0; t<types.length; t++){
    var tcolor = new THREE.Color(groups[types[t]]);
    tcolor = tcolor.getHexString();
    $("#legend ul").append("<li style='color:#"+tcolor+"'>"+types[t]+"</li>");
  }

  // sprite shown under the cursor / on selection
  var spmat = new THREE.SpriteMaterial( {
    color: 0xFFFFFF,
    map: new THREE.TextureLoader().load("textures/particle3.png"),
    blending: THREE.AdditiveBlending,
    depthTest: false,
    transparent: true,
  } );
  spriteInter = new THREE.Sprite( spmat );
  spriteInter.scale.set(50, 50, 1);
  parent.add( spriteInter );
  spriteGroup = new THREE.Group();
  parent.add(spriteGroup);

  // featured-paper diamond markers
  editorialmat = new THREE.SpriteMaterial( {
    transparent: true,
    color: 0xffffff,
    map: new THREE.TextureLoader().load("textures/particle4.png"),
  } );
  editorialmatSelect = new THREE.SpriteMaterial( {
    transparent: true,
    color: 0xffffff,
    map: new THREE.TextureLoader().load("textures/particle8.png"),
  } );
  editSprite = new THREE.Sprite( editorialmatSelect );
  editSprite.scale.set(60, 60, 1);
  editSprite.visible = false;

  newSystem();
  animate();
}

// ---- draw nodes and edges ----
function newSystem(){
  var lineptct = 0;
  var count = 0;
  var sizes= [],
  positions = [],
  colors= [],
  indices = [],
  positionsLines = [],
  colorsLines = [];

  // draw nodes
  for(key in nodes){
    var piece = nodes[key];
    count++;
    var pX = piece.x,
        pY = piece.y,
        pZ = piece.size*20;

    positions.push(pX,pY,pZ);
    sizes.push(piece.size*20*(h/1800));
    var color = new THREE.Color(groups[piece.type]);
    colors.push(color.r,color.g,color.b);

    var particle = new THREE.Vector3(pX, pY, pZ);
    if(key in editSelect){
      editSelect[key].pos = particle;
      addMarker("edit",particle,key);
    }
    if(key in poi){
      poi[key].pos = particle;
      addMarker("edit",particle,key);
    }

    nodeLabels.push(key);
    nodePositions.push([pX,pY,pZ]);
    nodeGroups[key] = piece.type;
  }

  var percent = useRand ? 1 : randFloat;

  // draw edges (only a sample of the full edge list, like the original)
  for(j=0;j<percent*edgelist.length;j++){
    var points = edgelist[j].points;
    if(nodes[edgelist[j].source] != undefined && nodes[edgelist[j].target]!= undefined && points.length > 0){
      var stype = nodes[edgelist[j].source].type;
      var ttype = nodes[edgelist[j].target].type;
      var c;
      if(stype != ttype){
        c = new THREE.Color(0xFFFFFF);
      }else{
        c = new THREE.Color(groups[stype]);
      }
      for(q=0;q<points.length; q++){
        if(q<points.length-2){
          indices.push( lineptct, lineptct + 1 );
        }else{
          indices.push( lineptct);
        }
        lineptct++;
        positionsLines.push(points[q].x,points[q].y,points[q].z);
        colorsLines.push(c.r,c.g,c.b);
      }
    }
  }
  console.log("line points: "+lineptct);
  nodeSizes = sizes;
  console.log("particles drawn: "+count);

  // particle geometry + shader material
  particles = new THREE.BufferGeometry();
  particles.addAttribute( 'position', new THREE.Float32BufferAttribute( positions, 3 ) );
  particles.addAttribute( 'customColor', new THREE.Float32BufferAttribute( colors, 3 ) );
  particles.addAttribute( 'size', new THREE.Float32BufferAttribute( sizes, 1 ) );

  var uniforms = {
    color: { value: new THREE.Color( 0xffffff ) },
    texture: { value: new THREE.TextureLoader().load( "textures/particle2.png" ) }
  };

  var pmaterial = new THREE.ShaderMaterial( {
    uniforms: uniforms,
    vertexShader: document.getElementById( 'vertexshader' ).textContent,
    fragmentShader: document.getElementById( 'fragmentshader' ).textContent,
  } );

  particleSystem = new THREE.Points(particles, pmaterial);
  particleSystem.rotation.x = Math.PI / -2;
  particleSystem.name = "points";
  parent.add(particleSystem);

  // edge line segments
  var lines = new THREE.BufferGeometry();
  lines.setIndex(new THREE.BufferAttribute(new Uint32Array(indices), 1));
  lines.addAttribute( 'position', new THREE.Float32BufferAttribute( positionsLines, 3 ) );
  lines.addAttribute( 'color', new THREE.Float32BufferAttribute( colorsLines, 3 ) );
  lines.computeBoundingSphere();
  var lineMaterial = new THREE.LineBasicMaterial({vertexColors: THREE.VertexColors, transparent: true, opacity: 0.2});
  var lineSegments = new THREE.LineSegments(lines, lineMaterial);
  lineSegments.rotation.x = Math.PI / -2;
  parent.add( lineSegments );
  scene.add(parent);
}

// ---- featured-paper markers (diamond + stem) ----
function addMarker(markerType,markerPos,markId){
  var marker = new THREE.Sprite(editorialmat);
  marker.scale.set(80, 80, 1);
  marker.position.set(markerPos.x,markerPos.z+256,-markerPos.y);
  spriteGroup.add(marker);
  marker.name = markId;
  var markerLine = new THREE.Geometry();
  markerLine.vertices.push(
    new THREE.Vector3(markerPos.x,markerPos.z,-markerPos.y),
    new THREE.Vector3(markerPos.x,markerPos.z+230,-markerPos.y)
  );
  var markLineMat = new THREE.LineBasicMaterial({color:editorialmat.color});
  var ml = new THREE.Line( markerLine, markLineMat );
  ml.name = markId;
  spriteGroup.add( ml);
  parent.add( spriteGroup );
}

function toggleGyro(){
  if(gyroPresent){
    gyroPresent = false;
    $('#toggle-gyro').empty();
    $('#toggle-gyro').append("Device motion off");
  }else{
    gyroPresent = true;
    $('#toggle-gyro').empty();
    $('#toggle-gyro').append("Device motion on");
  }
}

// ---- animation loop ----
function animate() {
  requestAnimationFrame( animate );
  controls.update();
  if(gyroPresent){
    controlsVR.update();
    var rotationOffset = dummy.quaternion.clone().inverse();
    var re = new THREE.Euler().setFromQuaternion( rotationOffset, 'XZY');
    re = new THREE.Euler(re.x*-1,re.y,re.z);
    parent.setRotationFromEuler(re);
  }
  render();
  if(spin){
    scene.rotation.y += 0.0001;
  }
  // pulsing selection sprite
  if(pulse == true){
    if(spriteInter.scale.x < (spriteSize + 50)){
      var si = spriteInter.scale.x += 0.25;
      spriteInter.scale.set(si,si,1);
    }else{pulse = false;}
  }else{
    if(spriteInter.scale.x > (spriteSize)){
      var si = spriteInter.scale.x -= 0.25;
      spriteInter.scale.set(si,si,1);
    }else{pulse = true;}
  }
  // camera fly-to
  if(camMove){
    if(camera.position.distanceTo(camDest) > 10){
      camera.position = camera.position.lerp(camDest,0.05);
    }else{
      camMove = false;
    }
  }
}

function render() {
  renderer.render( scene, camera );
}

// ---- fly camera to a paper by node id ----
function zoomTo(n){
  var zp = new THREE.Vector3(nodes[n].x,nodes[n].size*10, -nodes[n].y);
  if(editSelect[n]!= undefined || poi[n]!=undefined){
    var ob = scene.getObjectByName(n);
    spriteInter.position.copy(ob.position);
  }else{
    spriteInter.position.set(zp.x,zp.y,zp.z);
  }
  var zpn = zp.clone();
  zpn.normalize();
  camDest = new THREE.Vector3(zp.x + zpn.x*3500, zp.y + 400, zp.z + zpn.z*3500);
  camMove = true;
}

// ---- click handling: raycast for nodes/markers ----
function onClick(){
  raycaster.setFromCamera( mouse, camera );
  intersects = raycaster.intersectObjects([scene.getObjectByName("points"),spriteGroup], true);

  if(intersects.length > 0){
    var node;
    var ix;
    if(intersects[0].object.type == "Points"){
      ix = nodeLabels[intersects[0].index];
      node = nodes[ix];
    }else if(intersects[0].object.type == "Sprite"){
      ix = intersects[0].object.name;
      node = nodes[ix];
    }
    spriteInter.position.copy(intersects[0].point);
    spriteSize = node.size*h/1800;
    spriteInter.scale.set(spriteSize+25,spriteSize+25,1);
    if(node !=undefined){
      var c = new THREE.Color(groups[node.type]);
      c = c.getHexString();
      updateInfo(ix, c, node);
    }
  }
}

// ---- track mouse for raycasting ----
function onMouseMove( event ) {
  mouse.x = ( event.clientX / window.innerWidth ) * 2 - 1;
  mouse.y = - ( event.clientY / window.innerHeight ) * 2 + 1;
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight );
}

window.addEventListener( 'mousemove', onMouseMove, false );
document.getElementById("container").addEventListener( 'click', onClick, false );

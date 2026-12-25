/*
 * 영어 화면: 주소 뒤에 ?lang=en 을 붙이면 영어로 나옴. 글을 새로 쓰면 아래 표에도 넣을 것
 * (빠진 글은 한국어로 나오고, test/lang.test.mjs 가 찾아 줌)
 */
(function (g) {
  const EN = {
    '다람 전개도': 'Daram Nets', '예시': 'Examples', '문제': 'Quiz', '설정': 'Settings', '사진 찍기': 'Take a photo', '소리 끄기': 'Turn sound off', '소리 켜기': 'Turn sound on',
    '펼친 그림': 'Net', '펼친 그림 도구': 'Net tools', '전개도': 'Net', '접은 모양': 'Folded shape', '보기': 'View', '고치기': 'Edit',
    '마주 보는 면': 'Opposite faces', '만나는 모서리': 'Matching edges', '만나는 점': 'Meeting points', '되돌리기': 'Undo', '다시 하기': 'Redo', '면 지우기': 'Delete face', '새로 그리기': 'Start over',
    '처음 방향': 'Reset view', '돼요': 'Yes', '안 돼요': 'No', '그냥 접기': 'Just fold', '접기': 'Fold', '펼치기': 'Unfold', '접은 정도': 'How far it is folded', '한 면씩': 'Face by face',
    '다 고쳤어요': 'Done editing', '직접 그리기': 'Draw it', '닫기': 'Close',
    '사진에서 고르기': 'Pick from a photo', '문제집 전개도를': 'Get close to', '크게 찍어 주세요': 'the net on the page', '종이를 똑바로 내려다보고 찍으면 더 잘 찾아요.': 'Hold the camera straight above the paper for the best result.',
    '카메라로 찍기': 'Use camera', '사진 고르기': 'Choose a photo', '사진은 이 기기 안에서만 읽어요. 보내거나 저장하지 않아요.': 'The photo is read on this device only. It is never sent or saved.',
    '90도 돌리기': 'Rotate 90 degrees', '다른 사진': 'Another photo', '이 전개도 접기': 'Fold this net', '어떤 걸 접어 볼까요?': 'What shall we fold?',
    '접기 전에 예상 묻기': 'Ask for a guess first', '상자가 될지 먼저 생각한 뒤 접어요.': 'Think about the answer before folding.', '면에 이름 쓰기': 'Label the faces', '가, 나, 다… 를 면에 써요.': 'Write A, B, C… on the faces.', '전체 화면으로 보기': 'Full screen', '한국어로 보기': '한국어로 보기', 'English': 'English',
    '면은 12개까지 그릴 수 있어요.': 'You can draw up to 12 faces.', '면끼리 겹치게 놓을 수 없어요.': 'Faces cannot overlap.', '이 사진은 열 수 없어요. 다른 사진을 골라 주세요.': 'This photo cannot be opened. Please choose another one.',
    '면을 그려 보세요': 'Draw the faces', '모눈을 끌면 새 면이 생겨요. 면을 끌어 옮기고, 둥근 손잡이로 크기를 바꿔요.': 'Drag on the grid to add a face. Drag a face to move it, and use the round handles to resize it.',
    '아직 전개도가 없어요': 'No net yet', '문제집을 찍거나 모눈에 직접 그려 보세요.': 'Take a photo of your workbook, or draw a net on the grid.',
    '찍으면 접혀요': 'Snap it, fold it', '문제집 전개도를 사진으로 찍어 보세요. 상자는 끌어서 돌릴 수 있어요.': 'Take a photo of a net in your workbook. Drag the box to turn it.',
    '접으면 상자가 될까요?': 'Will it fold into a box?', '머릿속으로 먼저 접어 보세요.': 'Fold it in your head first.', '지금까지 {0}문제 가운데 {1}문제 맞힘': 'So far: {1} of {0} correct',
    '상자가 될까요…': 'Will it be a box…', '정말 될까요…': 'Will it really work…', '정말 안 될까요…': 'Will it really fail…', '접어 보세요': 'Fold it', '끝까지 접으면 결과가 나와요.': 'Fold it all the way to see the answer.',
    '예상이 맞았어요.': 'You guessed right.', '예상과 달랐어요.': 'Not what you guessed.', '정육면체가 돼요': 'It makes a cube', '직육면체가 돼요': 'It makes a cuboid', '상자가 되지 않아요': 'It does not make a box',
    '모든 모서리의 길이가 같아요.': 'All the edges are the same length.', '모서리 길이는 {0}칸, {1}칸, {2}칸이에요.': 'The edges are {0}, {1} and {2} squares long.',
    '같은 색 두 면이 서로 마주 보고, 크기가 같아요.': 'Two faces of the same color are opposite each other and the same size.', '파란 두 선이 접으면 만나서 한 모서리가 돼요.': 'The two blue lines meet and become one edge.', '펼친 그림에서 선을 하나 눌러 보세요.': 'Tap a line on the net.',
    '파란 점 {0}개가 접으면 한 꼭짓점에서 만나요.': 'The {0} blue points meet at one corner.', '펼친 그림에서 점을 하나 눌러 보세요.': 'Tap a point on the net.',
    '고른 면: 가로 {0}칸, 세로 {1}칸': 'Selected face: {0} wide, {1} tall', '실선은 자르는 선, 점선은 접는 선': 'Solid lines: cut. Dashed lines: fold.', '다음 문제': 'Next', '고쳐 보기': 'Fix it', '{0}/{1}면 접음': '{0}/{1} folded', '{0}° 접음': 'Folded {0}°',
    '정육면체 전개도 11가지': 'The 11 nets of a cube', '직육면체': 'Cuboids', '상자가 될까, 안 될까?': 'Box or not?', '각기둥·원기둥이 될까, 안 될까?': 'Prism or cylinder, or not?', '최근에 접은 것': 'Recently folded',
    '전개도를 찾고 있어요…': 'Looking for nets…', '전개도 {0}개를 찾았어요. 접을 것을 누르세요. 빠진 것은 손가락으로 네모를 그려 감싸세요.': 'Found {0} nets. Tap the one to fold. If one is missing, drag a box around it.', '저절로 찾지 못했어요. 전개도 하나를 손가락으로 네모를 그려 감싸 주세요.': 'No net was found. Drag a box around one net.',
    '꼼꼼하게 보고 있어요…': 'Taking a closer look…', '면 6개를 찾았어요. 파란 선이 사진과 맞으면 접어 보세요.': 'Found 6 faces. If the blue lines match the photo, fold it.', '면 {0}개를 찾았어요. 사진과 다르면 네모로 다시 감싸거나, 접은 뒤 ‘고치기’에서 바로잡으세요.': 'Found {0} faces. If that is not right, drag a box around the net again, or fix it later with Edit.',
    '감싼 곳을 읽고 있어요…': 'Reading that area…', '여기서는 전개도를 찾지 못했어요. 전개도 하나만 넉넉하게 감싸거나, 더 가까이에서 똑바로 찍어 보세요.': 'No net was found here. Leave a little space around just one net, or take a closer, straighter photo.', '접을 전개도를 누르거나, 손가락으로 네모를 그려 감싸세요.': 'Tap a net to fold, or drag a box around one.',
  };
  Object.assign(EN, {
    '각기둥': 'Prisms', '원기둥': 'Cylinders', '밑면과 옆면': 'Bases and sides', '문제에 나올 모양': 'Shapes in the quiz', '정육면체·직육면체': 'Cubes and cuboids', '이 전개도는 고칠 수 없어요. 예시에서 직육면체를 고르면 고칠 수 있어요.': 'This net cannot be edited. Pick a cuboid from Examples to edit.', '하나는 켜 두어야 해요.': 'Keep at least one on.',
    '접으면 각기둥이 될까요?': 'Will it fold into a prism?', '접으면 원기둥이 될까요?': 'Will it fold into a cylinder?', '{0}이 돼요': 'It makes {0}', '각기둥이 되지 않아요': 'It does not make a prism', '원기둥이 되지 않아요': 'It does not make a cylinder',
    '삼각형': 'triangles', '사각형': 'quadrilaterals', '오각형': 'pentagons', '육각형': 'hexagons', '칠각형': 'heptagons', '팔각형': 'octagons',
    '밑면은 {0} 2개, 옆면은 직사각형 {1}개예요. 높이는 {2}칸이에요.': 'It has 2 {0} as bases and {1} rectangles as sides. The height is {2} squares.', '반지름은 {0}칸, 높이는 {1}칸이에요. 옆면의 가로는 원의 둘레와 같아요.': 'The radius is {0} and the height is {1} squares. The side is as wide as the distance around the circle.',
    '빨간 두 면이 밑면이에요. 합동이고 서로 평행해요. 파란 면은 옆면이에요.': 'The two red faces are the bases. They are congruent and parallel. The blue faces are the sides.', '빨간 두 면이 밑면이에요. 합동인 원이고 서로 평행해요. 파란 면은 굽은 옆면이에요.': 'The two red faces are the bases. They are congruent, parallel circles. The blue face is the curved side.',
    '원의 둘레와 옆면의 가로는 길이가 같아요.': 'The distance around the circle equals the width of the side.', '원기둥은 옆면을 둥글게 말아서 만들어요': 'Roll the side to make a cylinder', '{0}% 접음': '{0}%', '원기둥 전개도를 찾았어요. 파란 선이 사진과 맞으면 접어 보세요.': 'Found the net of a cylinder. If the blue lines match the photo, fold it.', '각기둥 전개도를 찾았어요. 옆면이 {0}개예요. 파란 선이 사진과 맞으면 접어 보세요.': 'Found the net of a prism with {0} sides. If the blue lines match the photo, fold it.', '바른 전개도': 'Fix it',
  });
  Object.assign(EN, {
    '각뿔': 'Pyramids', '원뿔': 'Cones', '각뿔·원뿔이 될까, 안 될까?': 'Pyramid or cone, or not?', '접으면 각뿔이 될까요?': 'Will it fold into a pyramid?', '접으면 원뿔이 될까요?': 'Will it fold into a cone?', '각뿔이 되지 않아요': 'It does not make a pyramid', '원뿔이 되지 않아요': 'It does not make a cone',
    '밑면은 {0} 1개, 옆면은 삼각형 {1}개예요. 꼭짓점은 {2}개, 모서리는 {3}개예요.': 'It has 1 {0} as its base and {1} triangles as sides. It has {2} corners and {3} edges.', '반지름은 {0}칸, 모선은 {1}칸이에요. 옆면의 둥근 선은 원의 둘레와 같아요.': 'The radius is {0} and the slant height is {1} squares. The curved line is as long as the distance around the circle.',
    '빨간 면이 밑면이에요. 밑면은 1개예요. 파란 면은 옆면이고 모두 삼각형이에요.': 'The red face is the base. There is only one. The blue faces are the sides, and they are all triangles.', '빨간 면이 밑면이에요. 밑면은 원 1개예요. 파란 면은 굽은 옆면이에요.': 'The red face is the base. It is one circle. The blue face is the curved side.',
    '원의 둘레와 옆면의 둥근 선은 길이가 같아요.': 'The distance around the circle equals the curved line of the side.', '원뿔은 옆면을 둥글게 말아서 만들어요': 'Roll the side to make a cone', '각뿔 전개도를 찾았어요. 옆면이 {0}개예요. 파란 선이 사진과 맞으면 접어 보세요.': 'Found the net of a pyramid with {0} sides. If the blue lines match the photo, fold it.', '원뿔 전개도를 찾았어요. 파란 선이 사진과 맞으면 접어 보세요.': 'Found the net of a cone. If the blue lines match the photo, fold it.',
  });
  // 문장 속에서 쓰는 도형 이름 ('각기둥' 처럼 제목으로 쓰는 말과 다름)
  const NAME = { '원기둥': 'a cylinder', '삼각기둥': 'a triangular prism', '사각기둥': 'a quadrilateral prism', '오각기둥': 'a pentagonal prism', '육각기둥': 'a hexagonal prism', '칠각기둥': 'a heptagonal prism', '팔각기둥': 'an octagonal prism', '원뿔': 'a cone', '삼각뿔': 'a triangular pyramid', '사각뿔': 'a quadrilateral pyramid', '오각뿔': 'a pentagonal pyramid', '육각뿔': 'a hexagonal pyramid', '칠각뿔': 'a heptagonal pyramid', '팔각뿔': 'an octagonal pyramid' };
  const SHAPE = ['', '', '', 'triangle', 'quadrilateral', 'pentagon', 'hexagon', 'heptagon', 'octagon'];
  const en = /[?&]lang=en\b/.test(g.location ? g.location.search : ''), miss = new Set();
  const fill = (s, v) => s.replace(/\{(\d)\}/g, (_, i) => v[i]);
  const t = (ko, ...v) => { if (en && !EN[ko]) miss.add(ko); return fill((en && EN[ko]) || ko, v); };
  const named = (ko) => (en ? NAME[ko] : ko);
  // 상자가 안 되는 까닭
  function why(p) {
    if (!en) return p.text; const n = p.at.map((i) => g.NetCore.NAMES[i]), and = (l) => (l.length < 2 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
    return { loose: () => `Face${n.length > 1 ? 's' : ''} ${and(n)} ${n.length > 1 ? 'are' : 'is'} not connected. Every face must be joined to fold it.`, count: () => `There ${p.at[0] === 1 ? 'is 1 face' : `are ${p.at[0]} faces`}. A box needs 6 faces.`,
      overlap: () => `Faces ${and(n)} fold onto the same side.${p.six ? ' So another side is left open.' : ''}`, length: () => `Faces ${and(n)} meet at an edge, but the lengths are different. (${p.len.join(' and ')} squares)`, shift: () => `Faces ${and(n)} do not line up where they meet.`,
      same: () => `Faces ${and(n)} close the same end, so they overlap. The other end is left open.`, sides: () => `There are ${p.at[0]} sides. A ${SHAPE[p.at[1]]} base needs ${p.at[1]} sides.`, flip: () => `Face ${n[0]} is attached flipped over, so its edges do not match the sides.`, shape: () => `The two bases ${and(n)} have different shapes or sizes.`,
      bases: () => `There are 2 bases. This shape has only 1 base.`, short: () => 'The sides are too short to meet at the top, so a hole is left open.', bend: () => `The curved line is ${p.len[0]} squares long, but the distance around the circle is ${p.len[1]} squares. ${p.more ? 'The side overlaps itself.' : 'The side is too short and leaves a gap.'}`,
      size: () => `Circles ${and(n)} are different sizes. The two bases must be congruent.`, wrap: () => `The side is ${p.len[0]} squares wide, but the distance around the circle is ${p.len[1]} squares. ${p.more ? 'The side overlaps itself.' : 'The side is too short and leaves a gap.'}` }[p.type]();
  }
  // 화면에 미리 적힌 글 바꾸기
  function page() {
    if (!en) return; document.documentElement.lang = 'en'; document.title = 'Daram Nets';
    for (let i = 0; i < g.NetCore.NAMES.length; i++) g.NetCore.NAMES[i] = String.fromCharCode(65 + i);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode);
    for (const e of l) { const s = e.nodeValue.trim(); if (/[가-힣]/.test(s) && !e.parentNode.closest('script,style')) e.nodeValue = e.nodeValue.replace(s, t(s)); }
    for (const e of document.querySelectorAll('[aria-label]')) if (/[가-힣]/.test(e.getAttribute('aria-label'))) e.setAttribute('aria-label', t(e.getAttribute('aria-label')));
  }
  g.NetLang = { SHAPE, en, t, named, why, page, miss, EN };
})(typeof window !== 'undefined' ? window : globalThis);

import bpy, os, sys, time, traceback, io, contextlib
W = os.path.expanduser('~/Documents/TaichungBlender'); log = io.StringIO(); t0 = time.time()
def light(kind, loc, energy, size=1, rot=None, color=(1, 1, 1)):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = color
    if kind == 'AREA': d.size = size
    if kind == 'SUN': d.angle = .03
    o = bpy.data.objects.new('l', d); o.location = loc; bpy.context.scene.collection.objects.link(o)
    if rot: o.rotation_euler = rot
    return o
def shot(name, eye, look, lens=50, w=1500, h=800, samples=48):
    sc = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); o.location = G(eye); o.rotation_euler = (G(look) - G(eye)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = o; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90; sc.render.filepath = os.path.join(W, name); bpy.ops.render.render(write_still=True)
NEW = {'rail': 'build_rail', 'fleet': 'build_fleet', 'craft': 'build_craft', 'ports': 'build_ports', 'north': 'build_north', 'middle': 'build_middle', 'south': 'build_south', 'east': 'build_east', 'temples': 'build_temples', 'trees2': 'build_trees2', 'extra': 'build_extra', 'extra2': 'build_extra2', 'extra3': 'build_extra3'}
SETS = ('windows', 'car', 'shops', 'trees', 'street', 'bikes', 'cars', 'station', 'landmarks', 'heads', 'hair', 'clothes', 'limbs', 'gear')
words = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
with contextlib.redirect_stdout(log), contextlib.redirect_stderr(log):
    try:
        TW = [w for w in words if w in NEW]
        for f in ('models.py', 'models2.py', 'models3.py', 'models4.py', *(() if TW else ('people.py',)), 'tw_rail.py', 'tw_fleet.py', 'tw_marks.py', 'tw_extra.py', 'tw_ports.py'):
            p = os.path.join(W, f)
            if os.path.exists(p): exec(compile(open(p, encoding='utf8').read(), f, 'exec'))
        sc = reset(); ONLY = [w for w in words if w in SETS] or ([] if TW else list(SETS)); QUICK = 'quick' in words
        ground = Kit().box(0, -.05, 0, 90, .1, 90, '#8d8a82', bevel=0, seg=0).object('ground'); wall = Kit().box(0, 0, -.05, 40, 12, .1, '#cfc3a8', bevel=0, seg=0).object('wall'); floor = Kit().box(0, -.05, 0, 40, .1, 40, '#a39d8e', bevel=0, seg=0).object('floor'); back = Kit().box(0, 5, -.07, 40, 10, .1, '#cfc3a8', bevel=0, seg=0).object('back')
        def make(f, helpers=(), dist=.5, *a, bake=True, **kw):
            try:
                o = f(*a, **kw); name = o.name.split('.')[0]
                if bake: bake_ao(o, helpers, dist, 16 if QUICK else 48)
                export(o, name); print('ok', name, round(time.time() - t0, 1)); bpy.data.objects.remove(o, do_unlink=True)
            except Exception: print('FAILED', f.__name__, a); traceback.print_exc()
        if 'windows' in ONLY:
            for f in (win_slide, win_cage, win_balcony, win_louver, ac, win_terrace): make(f, (wall,), .55)
            make(tank, (ground,), .8)
        if 'car' in ONLY:
            for CAR_LEVEL in (1, 2): make(car, (ground,), .5)
            make(wheel, (), .15)
        if 'shops' in ONLY:
            for f in SHOPS: make(f, (floor, back), .7)
            for f, h in ((table_set, (floor,)), (pillar_kit, (floor,)), (signbox, ()), (awning, (back,))): make(f, h, .5)
        if 'trees' in ONLY:
            for f in TREES:
                for lo in (False, True): make(f, bake=False, lo=lo)
        if 'street' in ONLY:
            for f in STREET: make(f, (ground,) if f not in (signal_head, signal_lens, banner, paper_lantern) else (), .5, bake=f not in (signal_lens, banner, paper_lantern))
        if 'bikes' in ONLY:
            for f in (scooter, racer):
                for lo in (False, True): make(f, (ground,), .4, lo=lo)
            for q in (False, True): make(bike_wheel, (), .12, q)
        if 'cars' in ONLY:
            for CAR_LEVEL in (1, 2): make(coupe, (ground,), .5); make(van, (ground,), .6)
            make(wheel_sport, (), .15)
        if 'station' in ONLY and 'build_station' in globals(): build_station(make, ground)
        if 'landmarks' in ONLY and 'build_landmarks' in globals(): build_landmarks(make, ground)
        if any(w in ONLY for w in ('heads', 'hair', 'clothes', 'limbs', 'gear')) and 'build_people' in globals(): build_people(make, ONLY)
        for w in TW:
            MADE = set(os.listdir(W)); globals()[NEW[w]](make, ground); print('SET', w, round(time.time() - t0, 1))
        import zipfile, glob
        with zipfile.ZipFile(os.path.join(W, 'new.zip' if TW else 'all.zip'), 'w', zipfile.ZIP_STORED) as z:
            for f in sorted(glob.glob(os.path.join(W, '*.npz'))):
                if not TW or os.path.getmtime(f) > t0: z.write(f, os.path.basename(f))
        print('DONE', round(time.time() - t0, 1))
    except Exception: traceback.print_exc()
open(os.path.join(W, 'log.txt'), 'w', encoding='utf8').write(log.getvalue()); print(log.getvalue()[-900:])

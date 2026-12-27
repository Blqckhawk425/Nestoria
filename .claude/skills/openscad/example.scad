// Phone stand. Every size is a named value, in millimetres.
width = 70; depth = 80; wall = 5; slot = 12; tilt = 15; // [mm, mm, mm, mm, degrees]
$fn = 48;
module rounded(w, d, h, r = 4) linear_extrude(h) offset(r) offset(-r) square([w, d], center = true);
difference() {
  union() {
    rounded(width, depth, wall);
    translate([0, 8, 0]) rotate([-tilt, 0, 0]) translate([0, 0, 35]) cube([width - 8, wall, 70], center = true);
    translate([0, 8 - slot - wall, wall + 4]) cube([width - 8, wall, 12], center = true);
  }
  translate([0, 0, -50]) cube([200, 200, 100], center = true); // flat underside for printing
}

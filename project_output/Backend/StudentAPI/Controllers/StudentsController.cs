using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentAPI.Data;
using StudentAPI.Models;

namespace StudentAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class StudentsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public StudentsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/students
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Student>>> GetStudents(
            [FromQuery] string? search,
            [FromQuery] string? course,
            [FromQuery] bool? isActive)
        {
            var query = _context.Students.AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var lower = search.ToLower();
                query = query.Where(s =>
                    s.FirstName.ToLower().Contains(lower) ||
                    s.LastName.ToLower().Contains(lower) ||
                    s.Email.ToLower().Contains(lower));
            }

            if (!string.IsNullOrWhiteSpace(course))
                query = query.Where(s => s.Course == course);

            if (isActive.HasValue)
                query = query.Where(s => s.IsActive == isActive.Value);

            return await query.OrderBy(s => s.LastName).ToListAsync();
        }

        // GET: api/students/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Student>> GetStudent(int id)
        {
            var student = await _context.Students.FindAsync(id);
            if (student == null) return NotFound(new { message = $"Student with ID {id} not found." });
            return student;
        }

        // POST: api/students
        [HttpPost]
        public async Task<ActionResult<Student>> CreateStudent(Student student)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            if (await _context.Students.AnyAsync(s => s.Email == student.Email))
                return Conflict(new { message = "A student with this email already exists." });

            student.EnrollmentDate = DateTime.UtcNow;
            _context.Students.Add(student);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetStudent), new { id = student.Id }, student);
        }

        // PUT: api/students/5
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateStudent(int id, Student student)
        {
            if (id != student.Id) return BadRequest(new { message = "ID mismatch." });
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var existing = await _context.Students.FindAsync(id);
            if (existing == null) return NotFound(new { message = $"Student with ID {id} not found." });

            // Check email uniqueness (excluding self)
            if (await _context.Students.AnyAsync(s => s.Email == student.Email && s.Id != id))
                return Conflict(new { message = "Another student with this email already exists." });

            existing.FirstName = student.FirstName;
            existing.LastName = student.LastName;
            existing.Email = student.Email;
            existing.Course = student.Course;
            existing.Semester = student.Semester;
            existing.GPA = student.GPA;
            existing.IsActive = student.IsActive;

            await _context.SaveChangesAsync();
            return Ok(existing);
        }

        // DELETE: api/students/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteStudent(int id)
        {
            var student = await _context.Students.FindAsync(id);
            if (student == null) return NotFound(new { message = $"Student with ID {id} not found." });

            _context.Students.Remove(student);
            await _context.SaveChangesAsync();
            return Ok(new { message = $"Student '{student.FirstName} {student.LastName}' deleted successfully." });
        }

        // GET: api/students/stats
        [HttpGet("stats")]
        public async Task<ActionResult<object>> GetStats()
        {
            var students = await _context.Students.ToListAsync();
            return Ok(new
            {
                total = students.Count,
                active = students.Count(s => s.IsActive),
                inactive = students.Count(s => !s.IsActive),
                averageGpa = students.Any() ? Math.Round(students.Average(s => s.GPA), 2) : 0,
                courses = students.GroupBy(s => s.Course)
                                  .Select(g => new { course = g.Key, count = g.Count() })
                                  .OrderByDescending(x => x.count)
                                  .ToList()
            });
        }
    }
}
